import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Workroom, WorkroomDocument } from '../../../database/schemas/workroom.schema.js';

@Injectable()
export class WorkroomRepository {
  constructor(
    @InjectModel(Workroom.name)
    private readonly workroomModel: Model<WorkroomDocument>,
  ) {}

  async create(data: {
    orderId: Types.ObjectId;
    proposalId: Types.ObjectId;
    clientId: Types.ObjectId;
    freelancerId: Types.ObjectId;
    status?: string;
  }): Promise<WorkroomDocument> {
    const created = new this.workroomModel(data);
    return created.save();
  }

  async findById(id: string): Promise<WorkroomDocument | null> {
    return this.workroomModel.findById(id).exec();
  }

  async findByOrderId(orderId: string): Promise<WorkroomDocument | null> {
    if (!Types.ObjectId.isValid(orderId)) {
      return null;
    }
    return this.workroomModel.findOne({ orderId: new Types.ObjectId(orderId) }).exec();
  }

  async findByUserId(userId: string): Promise<WorkroomDocument[]> {
    const userObjectId = new Types.ObjectId(userId);
    return this.workroomModel
      .find({
        $or: [{ clientId: userObjectId }, { freelancerId: userObjectId }],
      })
      .populate('clientId', 'firstName lastName username avatar email')
      .populate('freelancerId', 'firstName lastName username avatar email')
      .sort({ updatedAt: -1 })
      .exec();
  }

  async updateStatus(id: string, status: string): Promise<WorkroomDocument | null> {
    return this.workroomModel.findByIdAndUpdate(id, { $set: { status } }, { new: true }).exec();
  }
}
