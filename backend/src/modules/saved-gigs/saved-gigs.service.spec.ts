import { Test, TestingModule } from '@nestjs/testing';
import { SavedGigsService } from './saved-gigs.service.js';
import { getModelToken } from '@nestjs/mongoose';
import { User } from '../../database/schemas/user.schema.js';
import { Gig } from '../../database/schemas/gig.schema.js';

describe('SavedGigsService', () => {
  let service: SavedGigsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SavedGigsService,
        {
          provide: getModelToken(User.name),
          useValue: {},
        },
        {
          provide: getModelToken(Gig.name),
          useValue: {},
        },
      ],
    }).compile();

    service = module.get<SavedGigsService>(SavedGigsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
