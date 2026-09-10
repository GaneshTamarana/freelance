import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Contract, ContractSchema } from '../../database/schemas/contract.schema.js';
import { FreelanceContractsService } from './freelance-contracts.service.js';
import { FreelanceContractsController } from './freelance-contracts.controller.js';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Contract.name, schema: ContractSchema }]),
  ],
  providers: [FreelanceContractsService],
  controllers: [FreelanceContractsController],
  exports: [FreelanceContractsService],
})
export class FreelanceContractsModule {}
