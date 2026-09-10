import { Test, TestingModule } from '@nestjs/testing';
import { SavedGigsController } from './saved-gigs.controller.js';
import { SavedGigsService } from './saved-gigs.service.js';

describe('SavedGigsController', () => {
  let controller: SavedGigsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SavedGigsController],
      providers: [
        {
          provide: SavedGigsService,
          useValue: {},
        },
      ],
    }).compile();

    controller = module.get<SavedGigsController>(SavedGigsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
