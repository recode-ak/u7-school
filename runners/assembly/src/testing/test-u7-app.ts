import { ReviewCampaignJsonRepo, ReviewJsonRepo } from '@u7-scl/be-peer-review';
import { WishJsonRepo } from '@u7-scl/be-wish';
import { ConsoleLogger } from '../console-logger';
import { DATA_FILES } from '../data-layout';
import { TEST_SCHOOL } from '../school';
import { U7App } from '../u7-app';

/**
 * Боевая сборка над каталогом данных теста (`mode: 'test'`, группы
 * `TEST_SCHOOL`, менторы — `roster` или список `TEST_SCHOOL`) и репозитории
 * желаний и peer-review — второй экземпляр над теми же файлами, без кеша: тест
 * раннера проверяет ими сохранённое, не импортируя реализаций (ARC-08, D-OS-6).
 */
export class TestU7App {
  readonly app: U7App;
  readonly wishRepo: WishJsonRepo;
  readonly reviewCampaignRepo: ReviewCampaignJsonRepo;
  readonly reviewRepo: ReviewJsonRepo;

  /**
   * `roster` — uuid'ы менторов школы: мир задаёт своих, не задевая
   * `TEST_SCHOOL`.
   */
  constructor(dbDir: string, roster: readonly string[] = TEST_SCHOOL.mentors) {
    this.app = new U7App(
      {
        mode: 'test',
        dbDir,
        communityGroup: TEST_SCHOOL.communityGroup,
        studentGroup: TEST_SCHOOL.studentGroup,
      },
      { logger: new ConsoleLogger(), school: { mentors: roster } },
    );
    this.wishRepo = new WishJsonRepo(`${dbDir}/${DATA_FILES.wish}`);
    this.reviewCampaignRepo = new ReviewCampaignJsonRepo(
      `${dbDir}/${DATA_FILES['review-campaign']}`,
    );
    this.reviewRepo = new ReviewJsonRepo(`${dbDir}/${DATA_FILES.review}`);
  }
}
