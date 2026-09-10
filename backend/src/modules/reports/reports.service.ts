import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, isValidObjectId } from 'mongoose';
import { Report, ReportDocument } from '../../database/schemas/report.schema.js';
import { MessagingGateway } from '../socket/messaging.gateway.js';

@Injectable()
export class ReportsService {
  constructor(
    @InjectModel(Report.name) private reportModel: Model<ReportDocument>,
    private readonly messagingGateway: MessagingGateway,
  ) { }

  async createReport(
    reporterId: string,
    reportedEntityType: string,
    reportedEntityId: string,
    reason: string,
    description?: string,
  ) {
    if (!isValidObjectId(reportedEntityId)) {
      throw new Error('Invalid reported entity ID');
    }

    // Prevent duplicate reports from the same user against the same entity
    const existing = await this.reportModel.findOne({
      reporterId: reporterId as any,
      reportedEntityId: reportedEntityId as any,
      status: 'pending',
    });
    if (existing) {
      throw new ConflictException(
        'You have already reported this content. It is under review.',
      );
    }

    const report = new this.reportModel({
      reporterId,
      reportedEntityType,
      reportedEntityId,
      // If it's a post, also store the postId for easy population
      postId: reportedEntityType === 'post' ? reportedEntityId : undefined,
      // If it's a story, also store the storyId for easy population
      storyId: reportedEntityType === 'story' ? reportedEntityId : undefined,
      reason,
      description,
      status: 'pending',
    });

    const savedReport = await report.save();

    // Broadcast the new report to monitors in real-time
    if (this.messagingGateway && this.messagingGateway.server) {
      this.messagingGateway.server.emit('report:new', savedReport);
    }

    return savedReport;
  }

  async getReports(
    status?: string,
    type?: string,
    userId?: string,
    role?: string,
  ) {
    const filter: any = {};
    if (status && status !== 'all') filter.status = status;
    if (type && type !== 'all') filter.reportedEntityType = type;

    const reports = await this.reportModel
      .find(filter)
      .populate('reporterId', 'firstName lastName email avatar username')
      .populate({
        path: 'postId',
        select: 'caption media fileType authorId createdAt',
        populate: {
          path: 'authorId',
          select: 'firstName lastName avatar username',
        },
      })
      .populate({
        path: 'storyId',
        select: 'mediaUrl mediaUrls mediaType userId createdAt',
        populate: {
          path: 'userId',
          select: 'firstName lastName avatar username',
        },
      })
      .sort({ createdAt: -1 })
      .exec();

    const rolesArr = role ? (Array.isArray(role) ? role : [role]) : [];
    if (
      userId &&
      rolesArr.includes('TEACHER') &&
      !rolesArr.includes('ADMIN') &&
      !rolesArr.includes('SUPER_ADMIN')
    ) {
      return reports.filter((report) => {
        if (report.reportedEntityType === 'post' && report.postId) {
          const author = (report.postId as any).authorId;
          const authorIdStr = author?._id?.toString() || author?.toString();
          return authorIdStr === userId;
        }
        if (report.reportedEntityType === 'story' && report.storyId) {
          const u = (report.storyId as any).userId;
          const uIdStr = u?._id?.toString() || u?.toString();
          return uIdStr === userId;
        }
        if (report.reportedEntityType === 'user') {
          return report.reportedEntityId?.toString() === userId;
        }
        return false;
      });
    }
    return reports;
  }

  async updateReportStatus(
    reportId: string,
    status: string,
    userId?: string,
    role?: string,
  ) {
    if (!isValidObjectId(reportId)) {
      throw new Error('Invalid report ID');
    }

    const validStatuses = ['pending', 'reviewed', 'resolved', 'dismissed'];
    if (!validStatuses.includes(status)) {
      throw new Error('Invalid status value');
    }

    const rolesArr = role ? (Array.isArray(role) ? role : [role]) : [];
    if (
      userId &&
      rolesArr.includes('TEACHER') &&
      !rolesArr.includes('ADMIN') &&
      !rolesArr.includes('SUPER_ADMIN')
    ) {
      const reports = await this.getReports(undefined, undefined, userId, role);
      const isAuthorized = reports.some((r) => r._id.toString() === reportId);
      if (!isAuthorized) {
        throw new ForbiddenException('Unauthorized to update this report');
      }
    }

    const report = await this.reportModel.findByIdAndUpdate(
      reportId,
      { status },
      { new: true },
    );
    if (!report) {
      throw new NotFoundException('Report not found');
    }
    return report;
  }

  async getStats(userId?: string, role?: string) {
    const rolesArr = role ? (Array.isArray(role) ? role : [role]) : [];
    if (
      userId &&
      rolesArr.includes('TEACHER') &&
      !rolesArr.includes('ADMIN') &&
      !rolesArr.includes('SUPER_ADMIN')
    ) {
      const allTeacherReports = await this.getReports(
        undefined,
        undefined,
        userId,
        role,
      );
      const total = allTeacherReports.length;
      const pending = allTeacherReports.filter(
        (r) => r.status === 'pending',
      ).length;
      const resolved = allTeacherReports.filter(
        (r) => r.status === 'resolved',
      ).length;
      const dismissed = allTeacherReports.filter(
        (r) => r.status === 'dismissed',
      ).length;
      return { total, pending, resolved, dismissed };
    }

    const [total, pending, resolved, dismissed] = await Promise.all([
      this.reportModel.countDocuments(),
      this.reportModel.countDocuments({ status: 'pending' }),
      this.reportModel.countDocuments({ status: 'resolved' }),
      this.reportModel.countDocuments({ status: 'dismissed' }),
    ]);
    return { total, pending, resolved, dismissed };
  }
}
