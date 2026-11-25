import { ReviewCampaignJsonRepo, ReviewJsonRepo } from '@u7-scl/be-peer-review';
import { WishJsonRepo } from '@u7-scl/be-wish';
import { ConsoleLogger } from '../console-logger';
import { DATA_FILES } from '../data-layout';
import { TEST_SCHOOL } from '../school';
import { U7App } from '../u7-app';

/**
 * Боевая сборка над каталогом данных теста (`mode: 'test'`, группы и менторы
 * `TEST_SCHOOL`) и репозитории желаний и peer-review — второй экземпляр над
 * теми же файлами, без кеша: тест раннера проверяет ими сохранённое, не
 * импортируя реализаций (ARC-08, D-OS-6).
 */
export class TestU7App {
  readonly app: U7App;
  readonly wishRepo: WishJsonRepo;
  readonly reviewCampaignRepo: ReviewCampaignJsonRepo;
  readonly reviewRepo: ReviewJsonRepo;

  constructor(dbDir: string) {
    this.app = new U7App(
      {
        mode: 'test',
        dbDir,
        communityGroup: TEST_SCHOOL.communityGroup,
        studentGroup: TEST_SCHOOL.studentGroup,
        mentors: [...TEST_SCHOOL.mentors],
      },
      { logger: new ConsoleLogger() },
    );
    this.wishRepo = new WishJsonRepo(`${dbDir}/${DATA_FILES.wish}`);
    this.reviewCampaignRepo = new ReviewCampaignJsonRepo(
      `${dbDir}/${DATA_FILES['review-campaign']}`,
    );
    this.reviewRepo = new ReviewJsonRepo(`${dbDir}/${DATA_FILES.review}`);
  }
}
