import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { WorkroomMessage, WorkroomMessageDocument } from '../../../database/schemas/workroom-message.schema.js';

@Injectable()
export class WorkroomMessageRepository {
  constructor(
    @InjectModel(WorkroomMessage.name)
    private readonly messageModel: Model<WorkroomMessageDocument>,
  ) {}

  async create(data: {
    workroomId: Types.ObjectId;
    senderId: Types.ObjectId;
    type: string;
    content: string;
  }): Promise<WorkroomMessageDocument> {
    const created = new this.messageModel(data);
    const saved = await created.save();
    return this.messageModel
      .findById(saved._id)
      .populate('senderId', 'firstName lastName username avatar email')
      .exec() as Promise<WorkroomMessageDocument>;
  }

  async findByWorkroomId(workroomId: string): Promise<WorkroomMessageDocument[]> {
    return this.messageModel
      .find({ workroomId: new Types.ObjectId(workroomId) })
      .populate('senderId', 'firstName lastName username avatar email')
      .sort({ createdAt: 1 })
      .exec();
  }
}
