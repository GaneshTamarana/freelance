import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  Proposal,
  ProposalDocument,
  ProposalStatus,
} from '../../database/schemas/proposal.schema.js';
import {
  FreelanceProject,
  FreelanceProjectDocument,
  ProjectStatus,
} from '../../database/schemas/freelance-project.schema.js';
import { CreateProposalDto, UpdateProposalDto } from './dto/proposal.dto.js';
import { FreelanceOrdersService } from '../freelance-orders/freelance-orders.service.js';
import { FreelanceContractsService } from '../freelance-contracts/freelance-contracts.service.js';
import { ContractStatus, ContractSource, ContractType } from '../../database/schemas/contract.schema.js';
import { PLATFORM_FEE_MULTIPLIER } from '../freelance-orders/constants/freelance.constants.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectConnection } from '@nestjs/mongoose';
import type { Connection } from 'mongoose';

@Injectable()
export class ProposalsService {
  constructor(
    @InjectModel(Proposal.name) private proposalModel: Model<ProposalDocument>,
    @InjectModel(FreelanceProject.name)
    private projectModel: Model<FreelanceProjectDocument>,
    private freelanceOrdersService: FreelanceOrdersService,
    private contractsService: FreelanceContractsService,
    private eventEmitter: EventEmitter2,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  async submit(
    freelancerId: string,
    dto: CreateProposalDto,
  ): Promise<Proposal> {
    if (dto.milestones && dto.milestones.length > 0) {
      const sum = dto.milestones.reduce((acc, m) => acc + m.amount, 0);
      if (sum !== dto.bidAmount) {
        throw new BadRequestException(
          `The sum of milestone budgets (${sum}) must exactly equal the bid amount (${dto.bidAmount}).`,
        );
      }
    }

    const project = await this.projectModel.findById(dto.projectId);
    if (!project) throw new NotFoundException('Project not found');
    if (project.status !== ProjectStatus.OPEN)
      throw new BadRequestException('Project is not open');

    if (project.clientId.toString() === freelancerId) {
      throw new BadRequestException(
        'You cannot submit a proposal to your own project',
      );
    }

    // ─── Rate Limit: max 10 proposals per 24-hour rolling window per freelancer ───
    const RATE_LIMIT = 10;
    const windowStart = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentCount = await this.proposalModel.countDocuments({
      freelancerId: new Types.ObjectId(freelancerId),
      createdAt: { $gte: windowStart },
    } as any);
    if (recentCount >= RATE_LIMIT) {
      throw new BadRequestException(
        `Proposal rate limit reached. You may submit a maximum of ${RATE_LIMIT} proposals per 24 hours.`,
      );
    }

    // Check for duplicate active proposal on the same project (ignore withdrawn or rejected proposals)
    const activeProposal = await this.proposalModel.findOne({
      projectId: new Types.ObjectId(dto.projectId),
      freelancerId: new Types.ObjectId(freelancerId),
      status: { $nin: [ProposalStatus.WITHDRAWN, ProposalStatus.REJECTED] },
    } as any);
    if (activeProposal) {
      throw new ConflictException(
        'You already submitted a proposal for this project',
      );
    }

    // Check if a previous withdrawn/rejected proposal exists for this (projectId, freelancerId)
    // If it exists, update it to avoid MongoDB E11000 duplicate index error
    const prevProposal = await this.proposalModel.findOne({
      projectId: new Types.ObjectId(dto.projectId),
      freelancerId: new Types.ObjectId(freelancerId),
    } as any);

    let proposal: any;
    if (prevProposal) {
      prevProposal.bidAmount = dto.bidAmount;
      prevProposal.estimatedDays = dto.estimatedDays;
      prevProposal.coverLetter = dto.coverLetter;
      prevProposal.milestones = (dto.milestones || []).map((m: any) => ({
        title: m.title,
        amount: m.amount,
        durationDays: m.durationDays,
      }));
      prevProposal.attachments = dto.attachments || [];
      prevProposal.links = dto.links || [];
      prevProposal.status = ProposalStatus.PENDING;
      (prevProposal as any).createdAt = new Date();
      proposal = await prevProposal.save();
    } else {
      proposal = await this.proposalModel.create({
        freelancerId: new Types.ObjectId(freelancerId),
        ...dto,
      } as any);
    }

    // Notify client about the new proposal
    this.eventEmitter.emit('proposal.received', {
      recipientId: project.clientId.toString(),
      projectTitle: project.title,
      projectId: project._id.toString(),
      freelancerId,
    });

    // Increment project proposal count
    await this.projectModel.updateOne(
      { _id: dto.projectId },
      { $inc: { proposalCount: 1 } },
    );

    return proposal as Proposal;
  }

  async findByProject(
    projectId: string,
    clientId: string,
    page = 1,
    limit = 20,
  ) {
    const safeLimit = Math.min(limit, 50);
    const skip = (Math.max(1, page) - 1) * safeLimit;

    const project = await this.projectModel
      .findById(projectId)
      .select('clientId')
      .lean();
    if (!project) throw new NotFoundException('Project not found');
    if ((project as any).clientId.toString() !== clientId)
      throw new ForbiddenException('Not your project');

    const filter = { projectId } as any;
    const [data, total] = await Promise.all([
      this.proposalModel
        .find(filter)
        .populate(
          'freelancerId',
          'firstName lastName avatar bio professionalHeadline',
        )
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(safeLimit)
        .lean(),
      this.proposalModel.countDocuments(filter),
    ]);

    return {
      data,
      total,
      page,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit),
    };
  }

  async findByFreelancer(freelancerId: string) {
    return this.proposalModel
      .find({ freelancerId } as any)
      .populate('freelancerId', 'firstName lastName avatar bio professionalHeadline skills rating jobSuccessScore reviewCount')
      .populate({
        path: 'projectId',
        select:
          'title category budgetMin budgetMax status description skillsRequired durationDays experienceLevel proposalCount clientId awardedFreelancerId',
        populate: {
          path: 'clientId',
          select: 'firstName lastName avatar',
        },
      })
      .sort({ createdAt: -1 })
      .lean();
  }

  async findById(proposalId: string, userId: string): Promise<ProposalDocument> {
    const isObjectId = Types.ObjectId.isValid(proposalId);
    const filter = isObjectId ? { _id: new Types.ObjectId(proposalId) } : { proposalId };
    const proposal = await this.proposalModel
      .findOne(filter as any)
      .populate('freelancerId', 'firstName lastName avatar bio professionalHeadline skills rating jobSuccessScore reviewCount')
      .populate({
        path: 'projectId',
        select:
          'title category budgetMin budgetMax status description skillsRequired durationDays experienceLevel proposalCount clientId awardedFreelancerId',
        populate: {
          path: 'clientId',
          select: 'firstName lastName avatar',
        },
      })
      .lean();
    if (!proposal) throw new NotFoundException('Proposal not found');
    return proposal as any;
  }

  /** Client accepts a proposal → create a FreelanceOrder in a transaction */
  async accept(
    proposalId: string,
    clientId: string,
    paymentInfo?: { rzpOrderId?: string; rzpPaymentId?: string },
  ): Promise<{ message: string; orderId: string }> {
    const session = await this.connection.startSession();
    session.startTransaction();

    try {
      const proposal = await this.proposalModel
        .findById(proposalId)
        .populate('projectId')
        .session(session);
      if (!proposal) throw new NotFoundException('Proposal not found');

      const project = proposal.projectId as any;
      if (!project) throw new NotFoundException('Project context missing');
      if (project.clientId.toString() !== clientId)
        throw new ForbiddenException('Not your project');

      // Robust status check
      const currentProjectStatus = project.status?.toLowerCase() || '';
      if (currentProjectStatus !== ProjectStatus.OPEN) {
        throw new BadRequestException('Project is no longer open');
      }

      if (proposal.status !== ProposalStatus.PENDING) {
        throw new BadRequestException('Proposal is no longer pending');
      }

      // Create Contract in PENDING state (frozen snapshot)
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours window
      const contract = await this.contractsService.create({
        clientId: new Types.ObjectId(clientId),
        freelancerId: proposal.freelancerId as any,
        projectId: project._id as any,
        proposalId: proposal._id as any,
        status: ContractStatus.PENDING,
        contractType: ContractType.FIXED,
        sourceType: ContractSource.PROJECT,
        contractTitle: project.title,
        agreedPrice: Math.round(proposal.bidAmount * PLATFORM_FEE_MULTIPLIER),
        currency: 'INR',
        agreedDeadline: new Date(Date.now() + proposal.estimatedDays * 86400000),
        acceptedAt: new Date(),
        expiresAt,
        snapshot: {
          title: project.title,
          description: project.description,
          requirements: proposal.coverLetter,
          deliverables: proposal.milestones.map(m => m.title).join(', '),
          attachments: project.attachments ?? [],
        },
        metadata: {
          platformVersion: '1.0.0',
          createdBy: new Types.ObjectId(clientId) as any,
        },
      }, session);

      // Transition Contract to ACTIVE since payment / escrow funding is confirmed here
      await this.contractsService.activateContract(contract._id.toString(), session);

      // Create the workroom order, passing contractId
      const order = await this.freelanceOrdersService.createFromProposal(
        {
          clientId,
          freelancerId: proposal.freelancerId.toString(),
          projectId: project._id.toString(),
          proposalId: proposal._id.toString(),
          contractId: contract._id.toString(),
          projectTitle: project.title,
          totalAmount: proposal.bidAmount,
          deadlineDays: proposal.estimatedDays,
          milestones: proposal.milestones.map((m) => ({
            title: m.title,
            amount: m.amount,
            durationDays: m.durationDays,
          })),
          razorpayOrderId: paymentInfo?.rzpOrderId,
          razorpayPaymentId: paymentInfo?.rzpPaymentId,
        },
        session,
      );

      // Update proposal status
      proposal.status = ProposalStatus.ACCEPTED;
      await proposal.save({ session });

      // Reject other proposals and close project
      await this.proposalModel.updateMany(
        { projectId: project._id, _id: { $ne: proposalId } },
        { status: ProposalStatus.REJECTED },
        { session },
      );
      await this.projectModel.updateOne(
        { _id: project._id },
        {
          status: ProjectStatus.AWARDED,
          awardedFreelancerId: proposal.freelancerId,
        },
        { session },
      );

      await session.commitTransaction();

      // Emit events after successful transaction
      this.eventEmitter.emit('proposal.accepted', {
        freelancerId: proposal.freelancerId.toString(),
        clientId,
        projectTitle: project.title,
        orderId: order.orderId,
      });

      return {
        message: 'Proposal accepted and order created',
        orderId: order.orderId,
      };
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  async reject(proposalId: string, clientId: string): Promise<Proposal> {
    const proposal = await this.proposalModel
      .findById(proposalId)
      .populate('projectId');
    if (!proposal) throw new NotFoundException('Proposal not found');
    const project = proposal.projectId as any;
    if (project.clientId.toString() !== clientId)
      throw new ForbiddenException('Not your project');

    proposal.status = ProposalStatus.REJECTED;
    return proposal.save();
  }

  async withdraw(proposalId: string, freelancerId: string): Promise<Proposal> {
    const proposal = await this.proposalModel.findById(proposalId);
    if (!proposal) throw new NotFoundException('Proposal not found');
    if (proposal.freelancerId.toString() !== freelancerId)
      throw new ForbiddenException('Not your proposal');

    if (proposal.status === ProposalStatus.PENDING) {
      await this.projectModel.updateOne(
        { _id: proposal.projectId },
        { $inc: { proposalCount: -1 } },
      ).catch(() => null);
    }

    proposal.status = ProposalStatus.WITHDRAWN;
    return proposal.save();
  }

  async update(id: string, userId: string, dto: UpdateProposalDto) {
    const proposal = await this.proposalModel.findById(id);
    if (!proposal) throw new NotFoundException('Proposal not found');

    if (proposal.freelancerId.toString() !== userId)
      throw new ForbiddenException('Not your proposal');
    if (proposal.status !== ProposalStatus.PENDING)
      throw new BadRequestException('Cannot edit a non-pending proposal');

    // Validate that the sum of milestones equals the bid amount if milestones or bidAmount is updated
    const targetBidAmount = dto.bidAmount !== undefined ? dto.bidAmount : proposal.bidAmount;
    const targetMilestones = dto.milestones !== undefined ? dto.milestones : proposal.milestones;
    if (targetMilestones && targetMilestones.length > 0) {
      const sum = targetMilestones.reduce((acc, m) => acc + m.amount, 0);
      if (sum !== targetBidAmount) {
        throw new BadRequestException(
          `The sum of milestone budgets (${sum}) must exactly equal the bid amount (${targetBidAmount}).`,
        );
      }
    }

    Object.assign(proposal, dto);
    return proposal.save();
  }
}
