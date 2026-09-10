import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken, getConnectionToken } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import { BadRequestException, InternalServerErrorException } from '@nestjs/common';
import mongoose, { Types } from 'mongoose';
import axios from 'axios';
import { jest, describe, beforeEach, afterEach, it, expect } from '@jest/globals';
import { FreelanceLedgerService } from './freelance-ledger.service.js';
import { LedgerTransaction, LedgerTransactionType } from '../../database/schemas/ledger-transaction.schema.js';
import { RedisService } from '../../infrastructure/redis/redis.service.js';
import { SellerProfilesService } from '../seller-profiles/seller-profiles.service.js';

describe('FreelanceLedgerService', () => {
  let service: FreelanceLedgerService;
  let ledgerModelMock: any;
  let configServiceMock: any;
  let redisServiceMock: any;
  let sellerProfilesServiceMock: any;
  let connectionMock: any;
  let sessionMock: any;

  beforeEach(async () => {
    // Spy on axios methods
    jest.spyOn(axios, 'post').mockImplementation(() => Promise.resolve({ data: {} }));
    jest.spyOn(axios, 'isAxiosError').mockReturnValue(false);
    // Mock Mongoose Model
    ledgerModelMock = {
      create: jest.fn(),
      aggregate: jest.fn(),
      find: jest.fn(),
      countDocuments: jest.fn(),
      updateMany: jest.fn(),
    };

    // Mock ConfigService
    configServiceMock = {
      get: jest.fn((key: string) => {
        if (key === 'RAZORPAY_KEY_ID') return 'rzp_key';
        if (key === 'RAZORPAY_KEY_SECRET') return 'rzp_secret';
        if (key === 'RAZORPAY_ACCOUNT_NUMBER') return 'acc_123';
        if (key === 'LEDGER_TX_HISTORY_DAYS') return 90;
        return null;
      }),
    };

    // Mock RedisService
    redisServiceMock = {
      isReady: jest.fn().mockReturnValue(true),
      set: jest.fn<any, any>().mockResolvedValue(true),
      del: jest.fn<any, any>().mockResolvedValue(1),
    };

    // Mock SellerProfilesService
    sellerProfilesServiceMock = {
      getRazorpayIds: jest.fn<any, any>().mockResolvedValue({
        razorpayFundAccountId: 'fa_123',
        razorpayContactId: 'cont_123',
      }),
      saveRazorpayIds: jest.fn<any, any>().mockResolvedValue(null),
    };

    // Mock Mongoose Connection and Session
    sessionMock = {
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      abortTransaction: jest.fn(),
      endSession: jest.fn(),
    };

    connectionMock = {
      startSession: jest.fn<any, any>().mockResolvedValue(sessionMock),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FreelanceLedgerService,
        {
          provide: getModelToken(LedgerTransaction.name),
          useValue: ledgerModelMock,
        },
        {
          provide: ConfigService,
          useValue: configServiceMock,
        },
        {
          provide: RedisService,
          useValue: redisServiceMock,
        },
        {
          provide: SellerProfilesService,
          useValue: sellerProfilesServiceMock,
        },
        {
          provide: getConnectionToken(),
          useValue: connectionMock,
        },
      ],
    }).compile();

    service = module.get<FreelanceLedgerService>(FreelanceLedgerService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('recordTransaction', () => {
    it('should successfully record a transaction with valid inputs', async () => {
      const validUserId = new Types.ObjectId().toString();
      const validOrderId = new Types.ObjectId().toString();
      const mockResult = [{ _id: 'tx_id', userId: validUserId }];

      ledgerModelMock.create.mockResolvedValue(mockResult);

      const data = {
        userId: validUserId,
        orderId: validOrderId,
        type: LedgerTransactionType.ESCROW_CREDIT,
        amount: 1000,
        description: 'Mock transaction',
      };

      const result = await service.recordTransaction(data);
      expect(result).toEqual(mockResult[0]);
      expect(ledgerModelMock.create).toHaveBeenCalledWith(
        [
          expect.objectContaining({
            userId: new Types.ObjectId(validUserId),
            orderId: new Types.ObjectId(validOrderId),
            type: LedgerTransactionType.ESCROW_CREDIT,
            amount: 1000,
            description: 'Mock transaction',
            isCleared: true,
          }),
        ],
        { session: undefined },
      );
    });

    it('should throw BadRequestException if userId is invalid', async () => {
      await expect(
        service.recordTransaction({
          userId: 'invalid-id',
          type: LedgerTransactionType.ESCROW_CREDIT,
          amount: 100,
          description: 'invalid user test',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if orderId is invalid', async () => {
      const validUserId = new Types.ObjectId().toString();
      await expect(
        service.recordTransaction({
          userId: validUserId,
          orderId: 'invalid-order-id',
          type: LedgerTransactionType.ESCROW_CREDIT,
          amount: 100,
          description: 'invalid order test',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should propagate MongoDB write failures', async () => {
      const validUserId = new Types.ObjectId().toString();
      ledgerModelMock.create.mockRejectedValue(new Error('DB Error'));

      await expect(
        service.recordTransaction({
          userId: validUserId,
          type: LedgerTransactionType.ESCROW_CREDIT,
          amount: 100,
          description: 'db failure test',
        }),
      ).rejects.toThrow('DB Error');
    });
  });

  describe('getWalletBalance', () => {
    it('should calculate available and pending balance and return transaction list', async () => {
      const validUserId = new Types.ObjectId().toString();
      const mockStats = [{ available: 5000, pending: 1500 }];
      const mockTxs = [{ description: 'Tx 1', clearsAt: new Date(), isCleared: true }];

      ledgerModelMock.aggregate.mockResolvedValue(mockStats);
      ledgerModelMock.find.mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn<any>().mockResolvedValue(mockTxs),
      } as any);
      ledgerModelMock.countDocuments.mockResolvedValue(1);

      const result = await service.getWalletBalance(validUserId);
      expect(result.availableBalance).toBe(5000);
      expect(result.pendingBalance).toBe(1500);
      expect(result.transactions).toEqual(mockTxs);
      expect(result.total).toBe(1);
    });

    it('should handle zero transactions and empty aggregation list', async () => {
      const validUserId = new Types.ObjectId().toString();
      ledgerModelMock.aggregate.mockResolvedValue([]);
      ledgerModelMock.find.mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn<any, any>().mockResolvedValue([]),
      } as any);
      ledgerModelMock.countDocuments.mockResolvedValue(0);

      const result = await service.getWalletBalance(validUserId);
      expect(result.availableBalance).toBe(0);
      expect(result.pendingBalance).toBe(0);
      expect(result.transactions).toEqual([]);
    });

    it('should throw BadRequestException if userId is invalid', async () => {
      await expect(service.getWalletBalance('invalid-id')).rejects.toThrow(BadRequestException);
    });
  });

  describe('clearPendingFunds', () => {
    it('should update all matching transactions and log result', async () => {
      ledgerModelMock.updateMany.mockResolvedValue({ modifiedCount: 5 });
      const result = await service.clearPendingFunds();
      expect(result.modifiedCount).toBe(5);
      expect(ledgerModelMock.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({ isCleared: false }),
        expect.objectContaining({ $set: { isCleared: true } }),
      );
    });
  });

  describe('clearOrderFunds', () => {
    it('should clear order funds if no active hold protection holds it back', async () => {
      const orderId = new Types.ObjectId().toString();
      const userId = new Types.ObjectId().toString();

      const pendingTxs = [
        { _id: 'tx1', clearsAt: new Date(Date.now() - 100000), isCleared: false }
      ];

      ledgerModelMock.find.mockReturnValue({
        lean: jest.fn<any>().mockResolvedValue(pendingTxs),
      } as any);
      ledgerModelMock.updateMany.mockResolvedValue({ modifiedCount: 1 });

      const result = await service.clearOrderFunds(orderId, userId);
      expect(result.success).toBe(true);
      expect(result.modifiedCount).toBe(1);
    });

    it('should throw BadRequestException if holds have not cleared yet', async () => {
      const orderId = new Types.ObjectId().toString();
      const userId = new Types.ObjectId().toString();

      const pendingTxs = [
        { _id: 'tx1', clearsAt: new Date(Date.now() + 100000), isCleared: false }
      ];

      ledgerModelMock.find.mockReturnValue({
        lean: jest.fn<any, any>().mockResolvedValue(pendingTxs),
      } as any);

      await expect(service.clearOrderFunds(orderId, userId)).rejects.toThrow(BadRequestException);
    });
  });

  describe('requestPayout', () => {
    it('should throw BadRequestException if payout request is locked (concurrent request)', async () => {
      const userId = new Types.ObjectId().toString();
      redisServiceMock.set.mockResolvedValue(false); // lock failed

      await expect(
        service.requestPayout(userId, 500, { upi: 'upi@pay' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if available balance is insufficient', async () => {
      const userId = new Types.ObjectId().toString();
      redisServiceMock.set.mockResolvedValue(true); // lock success

      // Stub getWalletBalance response inside service
      ledgerModelMock.aggregate.mockResolvedValue([{ available: 100, pending: 0 }]);
      ledgerModelMock.find.mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn<any, any>().mockResolvedValue([]),
      } as any);
      ledgerModelMock.countDocuments.mockResolvedValue(0);

      await expect(
        service.requestPayout(userId, 500, { upi: 'upi@pay' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should process payout successfully with Razorpay contact/fund creation and wallet debit', async () => {
      const userId = new Types.ObjectId().toString();
      redisServiceMock.set.mockResolvedValue(true); // lock success

      // Stub getWalletBalance response (available = 1000)
      ledgerModelMock.aggregate.mockResolvedValue([{ available: 1000, pending: 0 }]);
      ledgerModelMock.find.mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn<any, any>().mockResolvedValue([]),
      } as any);
      ledgerModelMock.countDocuments.mockResolvedValue(0);

      // Return empty stored IDs to trigger contact/fund creation
      sellerProfilesServiceMock.getRazorpayIds.mockResolvedValue({
        razorpayFundAccountId: null,
        razorpayContactId: null,
      });

      // Stub Axios calls
      (axios.post as any).mockImplementation((url: string) => {
        if (url.includes('/contacts')) {
          return Promise.resolve({ data: { id: 'cont_new' } });
        }
        if (url.includes('/fund_accounts')) {
          return Promise.resolve({ data: { id: 'fa_new' } });
        }
        if (url.includes('/payouts')) {
          return Promise.resolve({ data: { id: 'pout_123' } });
        }
        return Promise.reject(new Error('Unknown url'));
      });

      // Stub recordTransaction (create)
      ledgerModelMock.create.mockResolvedValue([{ _id: 'tx_payout' }]);

      const result = await service.requestPayout(userId, 500, {
        upi: 'upi@pay',
        holderName: 'John Doe',
      });

      expect(result.success).toBe(true);
      expect(result.razorpayPayoutId).toBe('pout_123');
      expect(sellerProfilesServiceMock.saveRazorpayIds).toHaveBeenCalledWith(
        userId,
        'cont_new',
        'fa_new',
      );
      expect(ledgerModelMock.create).toHaveBeenCalledWith(
        [
          expect.objectContaining({
            userId: new Types.ObjectId(userId),
            type: LedgerTransactionType.WALLET_DEBIT,
            amount: -500,
          }),
        ],
        { session: sessionMock },
      );
      expect(sessionMock.commitTransaction).toHaveBeenCalled();
    });

    it('should abort transaction and release lock if payout API fails', async () => {
      const userId = new Types.ObjectId().toString();
      redisServiceMock.set.mockResolvedValue(true); // lock success

      // Stub getWalletBalance response (available = 1000)
      ledgerModelMock.aggregate.mockResolvedValue([{ available: 1000, pending: 0 }]);
      ledgerModelMock.find.mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn<any, any>().mockResolvedValue([]),
      } as any);
      ledgerModelMock.countDocuments.mockResolvedValue(0);

      // Re-use existing IDs
      sellerProfilesServiceMock.getRazorpayIds.mockResolvedValue({
        razorpayFundAccountId: 'fa_exist',
        razorpayContactId: 'cont_exist',
      });

      // Stub Axios to fail payout
      (axios.post as any).mockRejectedValue(new Error('Razorpay API down'));
      (axios.isAxiosError as any).mockReturnValue(true);

      await expect(
        service.requestPayout(userId, 500, { upi: 'upi@pay' }),
      ).rejects.toThrow('Razorpay API down');

      expect(sessionMock.abortTransaction).toHaveBeenCalled();
      expect(sessionMock.endSession).toHaveBeenCalled();
      expect(redisServiceMock.del).toHaveBeenCalledWith(`lock:payout:${userId}`);
    });
  });

  describe('recordTransactionBatch (Double-Entry Zero-Sum Invariant)', () => {
    it('should successfully record a balanced multi-leg batch', async () => {
      const eventId = 'evt_fund_123';
      const userId = new Types.ObjectId().toString();

      ledgerModelMock.create.mockResolvedValue([{}, {}]);

      const entries: any[] = [
        {
          financialEventId: eventId,
          accountId: 'CLIENT_CLEARING',
          direction: 'DEBIT',
          amountPaise: 1100000,
          userId,
          type: LedgerTransactionType.ESCROW_DEBIT,
          description: 'Client payment',
        },
        {
          financialEventId: eventId,
          accountId: 'ESCROW_ACCOUNT',
          direction: 'CREDIT',
          amountPaise: 1100000,
          userId,
          type: LedgerTransactionType.ESCROW_CREDIT,
          description: 'Escrow custody',
        },
      ];

      const result = await service.recordTransactionBatch(entries, sessionMock);
      expect(ledgerModelMock.create).toHaveBeenCalled();
      expect(result).toHaveLength(2);
    });

    it('should reject an unbalanced batch where Debits !== Credits', async () => {
      const eventId = 'evt_unbalanced_456';
      const userId = new Types.ObjectId().toString();

      const entries: any[] = [
        {
          financialEventId: eventId,
          accountId: 'CLIENT_CLEARING',
          direction: 'DEBIT',
          amountPaise: 1100000,
          userId,
          type: LedgerTransactionType.ESCROW_DEBIT,
          description: 'Client payment',
        },
        {
          financialEventId: eventId,
          accountId: 'ESCROW_ACCOUNT',
          direction: 'CREDIT',
          amountPaise: 1000000, // 100,000 paise missing!
          userId,
          type: LedgerTransactionType.ESCROW_CREDIT,
          description: 'Escrow custody',
        },
      ];

      await expect(service.recordTransactionBatch(entries, sessionMock)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should reject batch with non-integer or negative amountPaise', async () => {
      const eventId = 'evt_invalid_789';
      const userId = new Types.ObjectId().toString();

      const entries: any[] = [
        {
          financialEventId: eventId,
          accountId: 'CLIENT_CLEARING',
          direction: 'DEBIT',
          amountPaise: 100.55, // floating point!
          userId,
          type: LedgerTransactionType.ESCROW_DEBIT,
          description: 'Invalid paise',
        },
        {
          financialEventId: eventId,
          accountId: 'ESCROW_ACCOUNT',
          direction: 'CREDIT',
          amountPaise: 100.55,
          userId,
          type: LedgerTransactionType.ESCROW_CREDIT,
          description: 'Invalid paise',
        },
      ];

      await expect(service.recordTransactionBatch(entries, sessionMock)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('handlePayoutWebhook & Reversal Recovery', () => {
    it('should update status on payout.processed', async () => {
      ledgerModelMock.updateOne = jest.fn<any, any>().mockResolvedValue({ modifiedCount: 1 });

      await service.handlePayoutWebhook({
        event: 'payout.processed',
        payload: {
          payout: {
            entity: { id: 'pout_123', reference_id: 'WD-001' },
          },
        },
      });

      expect(ledgerModelMock.updateOne).toHaveBeenCalledWith(
        { 'metadata.razorpayPayoutId': 'pout_123' },
        { $set: { 'metadata.status': 'PROCESSED' } },
      );
    });

    it('should record compensating credit on payout.reversed', async () => {
      const userId = new Types.ObjectId();
      ledgerModelMock.findOne = jest.fn<any, any>()
        .mockResolvedValueOnce({ _id: 'tx_123', userId, amount: -1000 }) // existing payout
        .mockResolvedValueOnce(null); // not yet reversed
      ledgerModelMock.create = jest.fn<any, any>().mockResolvedValue([{}]);

      await service.handlePayoutWebhook({
        event: 'payout.reversed',
        payload: {
          payout: {
            entity: { id: 'pout_rev_123', reference_id: 'WD-002' },
          },
        },
      });

      expect(ledgerModelMock.create).toHaveBeenCalledWith(
        [
          expect.objectContaining({
            userId: new Types.ObjectId(userId.toString()),
            type: LedgerTransactionType.PAYOUT_REVERSAL,
            amount: 1000,
          }),
        ],
        { session: undefined },
      );
    });
  });
});
