import { Injectable } from '@nestjs/common';
import { Types } from 'mongoose';
import { WorkroomActivityRepository } from '../repositories/workroom-activity.repository.js';
import { WorkroomActivityDocument } from '../../../database/schemas/workroom-activity.schema.js';

@Injectable()
export class ActivityService {
  constructor(
    private readonly activityRepository: WorkroomActivityRepository,
  ) {}

  async create(
    workroomId: string,
    type: 'CONTRACT_CREATED' | 'MESSAGE_SENT' | 'SYSTEM',
    actorId: string,
    metadata?: Record<string, any>,
  ): Promise<WorkroomActivityDocument> {
    return this.activityRepository.create({
      workroomId: new Types.ObjectId(workroomId),
      type,
      actorId: new Types.ObjectId(actorId),
      metadata: metadata || {},
    });
  }

  async findByWorkroomId(workroomId: string): Promise<WorkroomActivityDocument[]> {
    return this.activityRepository.findByWorkroomId(workroomId);
  }
}
