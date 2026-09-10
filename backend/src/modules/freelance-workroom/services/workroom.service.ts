import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { WorkroomRepository } from '../repositories/workroom.repository.js';
import { ActivityService } from './activity.service.js';
import { Workroom, WorkroomDocument } from '../../../database/schemas/workroom.schema.js';
import { FreelanceOrder, FreelanceOrderDocument } from '../../../database/schemas/freelance-order.schema.js';

@Injectable()
export class WorkroomService {
  constructor(
    private readonly workroomRepository: WorkroomRepository,
    private readonly activityService: ActivityService,
    @InjectModel(FreelanceOrder.name)
    private readonly orderModel: Model<FreelanceOrderDocument>,
  ) {}

  async initializeWorkroom(
    orderId: string,
    proposalId: string,
    clientId: string,
    freelancerId: string,
  ): Promise<WorkroomDocument> {
    // 1. Idempotency Check: return existing workroom if orderId matches
    const existing = await this.workroomRepository.findByOrderId(orderId);
    if (existing) {
      return existing;
    }

    // 2. Create new workroom record
    const workroom = await this.workroomRepository.create({
      orderId: new Types.ObjectId(orderId),
      proposalId: new Types.ObjectId(proposalId),
      clientId: new Types.ObjectId(clientId),
      freelancerId: new Types.ObjectId(freelancerId),
      status: 'active',
    });

    // 3. Log initial CONTRACT_CREATED activity
    await this.activityService.create(
      workroom._id.toString(),
      'CONTRACT_CREATED',
      clientId,
      {
        orderId,
        proposalId,
      },
    );

    return workroom;
  }

  async archiveWorkroom(workroomId: string): Promise<WorkroomDocument> {
    const updated = await this.workroomRepository.updateStatus(workroomId, 'archived');
    if (!updated) {
      throw new NotFoundException('Workroom not found');
    }
    return updated;
  }

  async closeWorkroom(workroomId: string): Promise<WorkroomDocument> {
    const updated = await this.workroomRepository.updateStatus(workroomId, 'completed');
    if (!updated) {
      throw new NotFoundException('Workroom not found');
    }
    return updated;
  }

  async findById(id: string): Promise<WorkroomDocument | null> {
    return this.workroomRepository.findById(id);
  }

  async findByOrderId(orderId: string): Promise<WorkroomDocument | null> {
    let workroom: WorkroomDocument | null = null;
    try {
      workroom = await this.workroomRepository.findByOrderId(orderId);
    } catch {
      // Ignore invalid ObjectId cast
    }

    if (!workroom) {
      try {
        let order: any = null;
        if (Types.ObjectId.isValid(orderId)) {
          order = await this.orderModel.findById(orderId).exec();
        }
        if (!order) {
          order = await this.orderModel.findOne({ orderId }).exec();
        }

        if (order) {
          workroom = await this.initializeWorkroom(
            order._id.toString(),
            order.proposalId ? order.proposalId.toString() : new Types.ObjectId().toString(),
            order.clientId.toString(),
            order.freelancerId.toString(),
          );
        }
      } catch (err) {
        // Suppress invalid ObjectId casts
      }
    }
    return workroom;
  }

  async findByUserId(userId: string): Promise<WorkroomDocument[]> {
    return this.workroomRepository.findByUserId(userId);
  }
}
