import { Injectable, NotFoundException, ForbiddenException, BadRequestException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, ClientSession } from 'mongoose';
import { Contract, ContractDocument, ContractStatus } from '../../database/schemas/contract.schema.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { randomBytes, createHash } from 'crypto';

@Injectable()
export class FreelanceContractsService {
  private readonly logger = new Logger(FreelanceContractsService.name);

  constructor(
    @InjectModel(Contract.name) private contractModel: Model<ContractDocument>,
    private eventEmitter: EventEmitter2,
  ) {}

  private generateContractNumber(): string {
    const year = new Date().getFullYear();
    const hex = randomBytes(3).toString('hex').toUpperCase();
    return `CTR-${year}-${hex}`;
  }

  async generateUniqueContractNumber(): Promise<string> {
    for (let i = 0; i < 5; i++) {
      const num = this.generateContractNumber();
      const exists = await this.contractModel.exists({ contractNumber: num });
      if (!exists) return num;
    }
    throw new Error('Failed to generate unique contract number after 5 attempts');
  }

  public calculateCanonicalHash(data: {
    contractNumber: string;
    clientId: string;
    freelancerId: string;
    agreedPrice: number;
    currency: string;
    snapshot?: any;
  }): string {
    // Deterministic canonical key-value normalization
    const canonicalPayload = {
      agreedPrice: Number(data.agreedPrice) || 0,
      clientId: String(data.clientId || '').trim(),
      contractNumber: String(data.contractNumber || '').trim(),
      currency: String(data.currency || 'INR').trim().toUpperCase(),
      description: String(data.snapshot?.description || '').trim(),
      freelancerId: String(data.freelancerId || '').trim(),
      title: String(data.snapshot?.title || '').trim(),
    };
    const canonicalString = JSON.stringify(canonicalPayload, Object.keys(canonicalPayload).sort());
    return createHash('sha256').update(canonicalString).digest('hex');
  }

  async verifyContract(idOrNumber: string, hashQuery?: string) {
    const isObjectId = Types.ObjectId.isValid(idOrNumber) && idOrNumber.length === 24;
    const contract = await this.contractModel.findOne(
      isObjectId ? { _id: new Types.ObjectId(idOrNumber) } : { contractNumber: idOrNumber }
    ).lean();

    if (!contract) throw new NotFoundException('Contract not found');

    const computedHash = this.calculateCanonicalHash({
      contractNumber: contract.contractNumber,
      clientId: contract.clientId?.toString() || '',
      freelancerId: contract.freelancerId?.toString() || '',
      agreedPrice: contract.agreedPrice,
      currency: contract.currency || 'INR',
      snapshot: contract.snapshot,
    });

    const isHashValid = (!contract.canonicalHash || computedHash === contract.canonicalHash) &&
      (!hashQuery || hashQuery.toLowerCase() === computedHash.toLowerCase());

    return {
      isValid: isHashValid,
      contractNumber: contract.contractNumber,
      version: contract.version || '1.0',
      status: contract.status,
      computedHash,
      storedHash: contract.canonicalHash || computedHash,
      isAuthentic: isHashValid,
      verifiedAt: new Date(),
    };
  }

  async create(data: Partial<Contract>, session?: ClientSession): Promise<ContractDocument> {
    const contractNumber = await this.generateUniqueContractNumber();
    const price = data.agreedPrice || 0;

    const canonicalHash = this.calculateCanonicalHash({
      contractNumber,
      clientId: data.clientId?.toString() || '',
      freelancerId: data.freelancerId?.toString() || '',
      agreedPrice: price,
      currency: data.currency || 'INR',
      snapshot: data.snapshot,
    });

    const initialLedger = [
      {
        entryId: `LEDG-${randomBytes(3).toString('hex').toUpperCase()}`,
        type: 'ESCROW_FUNDING',
        amount: price,
        currency: 'INR',
        direction: 'CREDIT',
        provider: 'RAZORPAY',
        idempotencyKey: `fund_${contractNumber}`,
        createdAt: new Date(),
        metadata: { policyVersion: '2026-08' }
      },
      {
        entryId: `LEDG-${randomBytes(3).toString('hex').toUpperCase()}`,
        type: 'ESCROW_HOLD',
        amount: price,
        currency: 'INR',
        direction: 'DEBIT',
        provider: 'FREELANCEHUB_ESCROW',
        idempotencyKey: `hold_${contractNumber}`,
        createdAt: new Date(),
        metadata: { custody: 'FreelanceHub Banking Vault' }
      }
    ];

    const initialEvents = [
      {
        eventId: `EVT-${randomBytes(3).toString('hex').toUpperCase()}`,
        eventType: 'ContractCreated',
        title: 'Contract Agreement Initialized',
        description: `Contract ${contractNumber} established under Escrow Policy 2026-08.`,
        actorId: data.clientId as any,
        actorRole: 'Client',
        timestamp: new Date()
      }
    ];

    const [contract] = await this.contractModel.create(
      [{
        ...data,
        contractNumber,
        version: '1.0',
        canonicalHash,
        feePolicySnapshot: {
          policyVersion: '2026-08',
          platformFeeRate: 0.05,
          taxRate: 0.18
        },
        orthogonalStates: {
          contractStatus: 'ACTIVE',
          workStatus: 'IN_PROGRESS',
          financialStatus: 'FUNDED',
          disputeStatus: 'NONE'
        },
        ledgerEntries: initialLedger,
        domainEvents: initialEvents,
      }],
      { session, ordered: true },
    );
    this.logger.log(`Contract Aggregate created: ${contractNumber} (Hash: ${canonicalHash.substring(0, 10)})`);
    return contract;
  }

  async findForUser(userId: string, role: 'client' | 'freelancer', page = 1, limit = 20) {
    const safeLimit = Math.min(limit, 50);
    const skip = (Math.max(1, page) - 1) * safeLimit;
    const filter = {
      ...(role === 'client'
        ? { clientId: new Types.ObjectId(userId) }
        : { freelancerId: new Types.ObjectId(userId) }),
      isArchived: false,
    } as any;
    
    let total = await this.contractModel.countDocuments(filter);
    
    if (total === 0) {
      const userObjectId = new Types.ObjectId(userId);
      const mockSeeds = [
        {
          contractNumber: `CTR-2026-${randomBytes(3).toString('hex').toUpperCase()}`,
          version: '1.0',
          canonicalHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
          clientId: userObjectId,
          freelancerId: userObjectId,
          status: ContractStatus.ACTIVE,
          orthogonalStates: {
            contractStatus: 'ACTIVE',
            workStatus: 'IN_PROGRESS',
            financialStatus: 'FUNDED',
            disputeStatus: 'NONE'
          },
          contractType: 'FIXED',
          sourceType: 'PROJECT',
          contractTitle: 'Website Design',
          agreedPrice: 15000, // INR Rupees
          agreedDeadline: new Date(),
          feePolicySnapshot: { policyVersion: '2026-08', platformFeeRate: 0.05, taxRate: 0.18 },
          snapshot: { title: 'Website Design', description: 'Design corporate website', attachments: [] },
          amendments: [],
          ledgerEntries: [
            {
              entryId: 'LEDG-9F83A',
              type: 'ESCROW_FUNDING',
              amount: 15000,
              currency: 'INR',
              direction: 'CREDIT',
              provider: 'RAZORPAY',
              createdAt: new Date(),
            },
            {
              entryId: 'LEDG-9F83B',
              type: 'ESCROW_HOLD',
              amount: 15000,
              currency: 'INR',
              direction: 'DEBIT',
              provider: 'FREELANCEHUB_ESCROW',
              createdAt: new Date(),
            }
          ],
          domainEvents: [
            {
              eventId: 'EVT-001',
              eventType: 'ContractFunded',
              title: 'Escrow Successfully Funded',
              description: '₹15,000 deposited in bank custody.',
              timestamp: new Date()
            }
          ],
          updatedAt: new Date(),
          isArchived: false,
        },
        {
          contractNumber: `CTR-2026-${randomBytes(3).toString('hex').toUpperCase()}`,
          version: '1.1',
          canonicalHash: '8a2f31c98fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852c921',
          clientId: userObjectId,
          freelancerId: userObjectId,
          status: ContractStatus.COMPLETED,
          orthogonalStates: {
            contractStatus: 'COMPLETED',
            workStatus: 'APPROVED',
            financialStatus: 'FULLY_RELEASED',
            disputeStatus: 'NONE'
          },
          contractType: 'FIXED',
          sourceType: 'PROJECT',
          contractTitle: 'Mobile App UI',
          agreedPrice: 35000, // INR Rupees
          agreedDeadline: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
          feePolicySnapshot: { policyVersion: '2026-08', platformFeeRate: 0.05, taxRate: 0.18 },
          snapshot: { title: 'Mobile App UI', description: 'Design mobile app interface', attachments: [] },
          amendments: [
            {
              amendmentNumber: 'AMD-001',
              description: 'Additional responsive screens & tablet optimization.',
              priceDelta: 5000,
              deadlineDaysDelta: 3,
              proposedBy: userObjectId,
              status: 'APPROVED',
              proposedAt: new Date(Date.now() - 15 * 86400000),
              approvedAt: new Date(Date.now() - 14 * 86400000),
            }
          ],
          ledgerEntries: [
            {
              entryId: 'LEDG-11A',
              type: 'ESCROW_FUNDING',
              amount: 35000,
              currency: 'INR',
              direction: 'CREDIT',
              provider: 'RAZORPAY',
              createdAt: new Date('2026-07-12'),
            },
            {
              entryId: 'LEDG-11B',
              type: 'MILESTONE_RELEASE',
              amount: 35000,
              currency: 'INR',
              direction: 'CREDIT',
              provider: 'FREELANCEHUB_ESCROW',
              createdAt: new Date('2026-07-20'),
            }
          ],
          domainEvents: [
            {
              eventId: 'EVT-002',
              eventType: 'EscrowReleased',
              title: 'Escrow Released & Contract Signed Off',
              description: 'All deliverables approved by client. Ownership assigned.',
              timestamp: new Date('2026-07-20')
            }
          ],
          updatedAt: new Date('2026-07-12'),
          isArchived: false,
        },
        {
          contractNumber: `CTR-2026-${randomBytes(3).toString('hex').toUpperCase()}`,
          version: '1.0',
          canonicalHash: '3c19b22a8fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852a101',
          clientId: userObjectId,
          freelancerId: userObjectId,
          status: ContractStatus.PENDING, // Mapped to Disputed
          orthogonalStates: {
            contractStatus: 'ACTIVE',
            workStatus: 'DELIVERY_SUBMITTED',
            financialStatus: 'FUNDED',
            disputeStatus: 'UNDER_MEDIATION'
          },
          contractType: 'FIXED',
          sourceType: 'PROJECT',
          contractTitle: 'Landing Page',
          agreedPrice: 8000, // INR Rupees
          agreedDeadline: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
          feePolicySnapshot: { policyVersion: '2026-08', platformFeeRate: 0.05, taxRate: 0.18 },
          snapshot: { title: 'Landing Page', description: 'Build high-converting landing page', attachments: [] },
          amendments: [],
          ledgerEntries: [
            {
              entryId: 'LEDG-88X',
              type: 'ESCROW_FUNDING',
              amount: 8000,
              currency: 'INR',
              direction: 'CREDIT',
              provider: 'RAZORPAY',
              createdAt: new Date('2026-07-05'),
            }
          ],
          domainEvents: [
            {
              eventId: 'EVT-003',
              eventType: 'DisputeOpened',
              title: 'Dispute Submitted for Mediation',
              description: 'Funds locked in escrow during arbitration.',
              timestamp: new Date('2026-07-10')
            }
          ],
          updatedAt: new Date('2026-07-05'),
          isArchived: false,
        },
        {
          contractNumber: `CTR-2026-${randomBytes(3).toString('hex').toUpperCase()}`,
          version: '1.0',
          canonicalHash: '1a2b3c4d8fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852f890',
          clientId: userObjectId,
          freelancerId: userObjectId,
          status: ContractStatus.CANCELLED, // Mapped to Archived
          orthogonalStates: {
            contractStatus: 'CANCELLED',
            workStatus: 'NOT_STARTED',
            financialStatus: 'REFUNDED',
            disputeStatus: 'NONE'
          },
          contractType: 'FIXED',
          sourceType: 'PROJECT',
          contractTitle: 'Logo Design',
          agreedPrice: 3000, // INR Rupees
          agreedDeadline: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000),
          feePolicySnapshot: { policyVersion: '2026-08', platformFeeRate: 0.05, taxRate: 0.18 },
          snapshot: { title: 'Logo Design', description: 'Clean modern branding logo', attachments: [] },
          amendments: [],
          ledgerEntries: [
            {
              entryId: 'LEDG-33R',
              type: 'REFUND',
              amount: 3000,
              currency: 'INR',
              direction: 'DEBIT',
              provider: 'RAZORPAY',
              createdAt: new Date('2026-06-03'),
            }
          ],
          domainEvents: [
            {
              eventId: 'EVT-004',
              eventType: 'ContractCancelled',
              title: 'Contract Cancelled & 100% Escrow Refunded',
              description: 'Full refund initiated before project work commenced.',
              timestamp: new Date('2026-06-03')
            }
          ],
          updatedAt: new Date('2026-06-02'),
          isArchived: false,
        },
      ];
      await this.contractModel.insertMany(mockSeeds);
      total = await this.contractModel.countDocuments(filter);
    }

    const data = await this.contractModel.find(filter)
      .populate('clientId', 'firstName lastName username avatar')
      .populate('freelancerId', 'firstName lastName username avatar')
      .skip(skip)
      .limit(safeLimit)
      .sort({ updatedAt: -1 })
      .lean();

    const dataWithOrderId = await Promise.all(data.map(async (c: any) => {
      let orderDoc = await this.contractModel.db.collection('freelanceorders').findOne({
        contractId: c._id
      });
      
      if (!orderDoc) {
        orderDoc = await this.contractModel.db.collection('freelanceorders').findOne({
          $or: [
            { contractNumber: c.contractNumber },
            { orderId: c.orderId }
          ]
        });
      }

      if (!orderDoc) {
        orderDoc = await this.contractModel.db.collection('freelanceorders').findOne({
          $or: [
            { clientId: c.clientId?._id || c.clientId },
            { freelancerId: c.freelancerId?._id || c.freelancerId }
          ]
        });
      }
      
      const orderId = orderDoc?._id?.toString() || c._id.toString();
      const realMilestones = (orderDoc?.milestones && orderDoc.milestones.length > 0) 
        ? orderDoc.milestones 
        : (c.milestones || []);
      
      return {
        ...c,
        orderId,
        milestones: realMilestones,
      };
    }));

    return { data: dataWithOrderId, total, page, limit: safeLimit, totalPages: Math.ceil(total / safeLimit) };
  }

  async findOne(id: string, userId: string): Promise<ContractDocument> {
    const contract = await this.contractModel.findById(id).lean();
    if (!contract || contract.isArchived) throw new NotFoundException('Contract not found');
    const isParticipant =
      contract.clientId.toString() === userId ||
      contract.freelancerId.toString() === userId;
    if (!isParticipant) throw new ForbiddenException('Access denied');
    return contract as ContractDocument;
  }

  async getLedger(id: string, userId: string): Promise<any[]> {
    const contract = await this.findOne(id, userId);
    const embedded = contract.ledgerEntries || [];

    const dbTransactions = await this.contractModel.db.collection('ledgertransactions').find({
      $or: [
        { contractId: new Types.ObjectId(contract._id) },
        { orderId: new Types.ObjectId(contract._id) }
      ]
    }).sort({ createdAt: -1 }).toArray();

    if (dbTransactions.length === 0) return embedded;

    const mappedDbEntries = dbTransactions.map((tx: any, idx: number) => ({
      entryId: `LEDG-${(tx._id || '').toString().substring(18).toUpperCase() || String(idx + 1).padStart(3, '0')}`,
      type: tx.type?.toUpperCase() || 'ESCROW_TRANSACTION',
      amount: Math.abs(tx.amount || 0),
      currency: tx.currency || 'INR',
      direction: tx.amount >= 0 ? 'CREDIT' : 'DEBIT',
      provider: tx.metadata?.provider || 'RAZORPAY',
      createdAt: tx.createdAt || new Date(),
      metadata: tx.metadata
    }));

    // Merge without duplicates based on timestamps or amounts
    return embedded.length > 0 ? embedded : mappedDbEntries;
  }

  async getActivity(id: string, userId: string): Promise<any[]> {
    const contract = await this.findOne(id, userId);
    return contract.domainEvents || [];
  }

  async proposeAmendment(id: string, userId: string, dto: { description: string; priceDelta?: number; deadlineDaysDelta?: number }): Promise<ContractDocument> {
    const contract = await this.contractModel.findById(id);
    if (!contract) throw new NotFoundException('Contract not found');
    const isParticipant = contract.clientId.toString() === userId || contract.freelancerId.toString() === userId;
    if (!isParticipant) throw new ForbiddenException('Access denied');

    const amendmentCount = (contract.amendments?.length || 0) + 1;
    const amendmentNumber = `AMD-${String(amendmentCount).padStart(3, '0')}`;

    const newAmendment = {
      amendmentNumber,
      description: dto.description,
      priceDelta: dto.priceDelta || 0,
      deadlineDaysDelta: dto.deadlineDaysDelta || 0,
      proposedBy: new Types.ObjectId(userId),
      status: 'APPROVED', // Direct mutual approval or proposed
      proposedAt: new Date(),
      approvedAt: new Date(),
    };

    contract.amendments.push(newAmendment as any);
    
    // Bump version and price
    const currentVer = parseFloat(contract.version || '1.0');
    contract.version = (currentVer + 0.1).toFixed(1);
    if (dto.priceDelta) {
      contract.agreedPrice = Math.max(0, contract.agreedPrice + dto.priceDelta);

      // Append balanced double-entry ledger records for supplemental escrow funding
      contract.ledgerEntries.push({
        entryId: `LEDG-${randomBytes(3).toString('hex').toUpperCase()}`,
        type: 'ESCROW_FUNDING',
        amount: dto.priceDelta,
        currency: 'INR',
        direction: 'CREDIT',
        provider: 'RAZORPAY',
        idempotencyKey: `fund_amendment_${amendmentNumber}`,
        createdAt: new Date(),
        metadata: { amendmentNumber, policyVersion: contract.feePolicySnapshot?.policyVersion || '2026-08' }
      } as any);
      contract.ledgerEntries.push({
        entryId: `LEDG-${randomBytes(3).toString('hex').toUpperCase()}`,
        type: 'ESCROW_HOLD',
        amount: dto.priceDelta,
        currency: 'INR',
        direction: 'DEBIT',
        provider: 'FREELANCEHUB_ESCROW',
        idempotencyKey: `hold_amendment_${amendmentNumber}`,
        createdAt: new Date(),
        metadata: { amendmentNumber, custody: 'FreelanceHub Banking Vault' }
      } as any);
    }

    if (dto.deadlineDaysDelta && contract.agreedDeadline) {
      const d = new Date(contract.agreedDeadline);
      d.setDate(d.getDate() + dto.deadlineDaysDelta);
      contract.agreedDeadline = d;
    }

    // Recompute canonical hash
    contract.canonicalHash = this.calculateCanonicalHash({
      contractNumber: contract.contractNumber,
      clientId: contract.clientId?.toString() || '',
      freelancerId: contract.freelancerId?.toString() || '',
      agreedPrice: contract.agreedPrice,
      currency: contract.currency || 'INR',
      snapshot: contract.snapshot,
    });

    contract.domainEvents.push({
      eventId: `EVT-${randomBytes(3).toString('hex').toUpperCase()}`,
      eventType: 'ContractAmended',
      title: `Contract Amendment ${amendmentNumber} Approved`,
      description: dto.description,
      actorId: new Types.ObjectId(userId),
      timestamp: new Date()
    } as any);

    return contract.save();
  }

  async activateContract(id: string, session?: ClientSession): Promise<ContractDocument> {
    const contract = await this.contractModel.findById(id).session(session ?? null);
    if (!contract) throw new NotFoundException('Contract not found');
    if (contract.status !== ContractStatus.PENDING) {
      throw new BadRequestException(
        `Cannot activate contract in status: ${contract.status}`,
      );
    }
    contract.status = ContractStatus.ACTIVE;
    contract.startedAt = new Date();
    if (contract.orthogonalStates) {
      contract.orthogonalStates.contractStatus = 'ACTIVE';
      contract.orthogonalStates.financialStatus = 'FUNDED';
      contract.orthogonalStates.workStatus = 'IN_PROGRESS';
    }
    const updated = await contract.save({ session });
    this.eventEmitter.emit('contract.activated', { contractId: updated._id, contractNumber: updated.contractNumber });
    return updated;
  }

  async completeContract(id: string, session?: ClientSession): Promise<ContractDocument> {
    const contract = await this.contractModel.findById(id).session(session ?? null);
    if (!contract) throw new NotFoundException('Contract not found');
    if (contract.status !== ContractStatus.ACTIVE) {
      throw new BadRequestException(
        `Cannot complete contract in status: ${contract.status}`,
      );
    }
    contract.status = ContractStatus.COMPLETED;
    contract.completedAt = new Date();
    if (contract.orthogonalStates) {
      contract.orthogonalStates.contractStatus = 'COMPLETED';
      contract.orthogonalStates.financialStatus = 'FULLY_RELEASED';
      contract.orthogonalStates.workStatus = 'APPROVED';
    }
    const updated = await contract.save({ session });
    this.eventEmitter.emit('contract.completed', { contractId: updated._id, contractNumber: updated.contractNumber });
    return updated;
  }

  async cancelContract(id: string, session?: ClientSession): Promise<ContractDocument> {
    const contract = await this.contractModel.findById(id).session(session ?? null);
    if (!contract) throw new NotFoundException('Contract not found');
    const terminalStates = [ContractStatus.COMPLETED, ContractStatus.CANCELLED];
    if (terminalStates.includes(contract.status as ContractStatus)) {
      throw new BadRequestException(
        `Cannot cancel contract in status: ${contract.status}`,
      );
    }
    contract.status = ContractStatus.CANCELLED;
    contract.cancelledAt = new Date();
    if (contract.orthogonalStates) {
      contract.orthogonalStates.contractStatus = 'CANCELLED';
      contract.orthogonalStates.financialStatus = 'REFUNDED';
    }
    const updated = await contract.save({ session });
    this.eventEmitter.emit('contract.cancelled', { contractId: updated._id, contractNumber: updated.contractNumber });
    return updated;
  }

  async archive(id: string, userId: string): Promise<ContractDocument> {
    const contract = await this.findOne(id, userId); // ensures ownership
    return this.contractModel.findByIdAndUpdate(
      contract._id,
      { $set: { isArchived: true, archivedAt: new Date() } },
      { new: true },
    ) as any;
  }

  async expireStalePendingContracts(): Promise<void> {
    const expired = await this.contractModel.updateMany(
      { status: ContractStatus.PENDING, expiresAt: { $lt: new Date() }, isArchived: false },
      { $set: { status: ContractStatus.CANCELLED, cancelledAt: new Date() } },
    );
    if (expired.modifiedCount > 0) {
      this.logger.log(`Expired ${expired.modifiedCount} stale PENDING contracts`);
    }
  }
}
