import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { WorkroomActivity, WorkroomActivityDocument } from '../../../database/schemas/workroom-activity.schema.js';

@Injectable()
export class WorkroomActivityRepository {
  constructor(
    @InjectModel(WorkroomActivity.name)
    private readonly activityModel: Model<WorkroomActivityDocument>,
  ) {}

  async create(data: {
    workroomId: Types.ObjectId;
    type: string;
    actorId: Types.ObjectId;
    metadata?: Record<string, any>;
  }): Promise<WorkroomActivityDocument> {
    const created = new this.activityModel(data);
    const saved = await created.save();
    return this.activityModel
      .findById(saved._id)
      .populate('actorId', 'firstName lastName username avatar email')
      .exec() as Promise<WorkroomActivityDocument>;
  }

  async findByWorkroomId(workroomId: string): Promise<WorkroomActivityDocument[]> {
    return this.activityModel
      .find({ workroomId: new Types.ObjectId(workroomId) })
      .populate('actorId', 'firstName lastName username avatar email')
      .sort({ createdAt: 1 })
      .exec();
  }
}
