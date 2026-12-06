import type {
  CommunityBuildDetailData,
  CommunityBuildSummary,
  CommunityMeta,
  CommunityRecommendations,
  CommunityReview,
  CommunityShowcase,
  MyPublication,
} from '../model';

import { StatValues, type Stat } from '@/domain';
import type { BuildSnapshot } from '@/feature/persistence';
import type {
  BuildDetail,
  BuildSummary,
  MetaResponse,
  MyPublication as MyPublicationDto,
  RecommendationsResponse,
  Review,
  ShowcaseResponse,
} from '@server/feature/community/community.schema';

const STATS = Object.keys(StatValues) as Stat[];

/** Every stat, 0 when the API omits it. */
const toStats = (
  stats: Readonly<Record<string, number>>,
): Record<Stat, number> =>
  Object.fromEntries(STATS.map((stat) => [stat, stats[stat] ?? 0])) as Record<
    Stat,
    number
  >;

/** Detail whose snapshot went through decodeCommunitySnapshot. */
export type DecodedBuildDetail = Omit<BuildDetail, 'content'> & {
  content: {
    snapshot: BuildSnapshot;
    stats: Readonly<Record<string, number>>;
  } | null;
};

export const toSummaryDomain = (dto: BuildSummary): CommunityBuildSummary => ({
  id: dto.id,
  title: dto.title,
  description: dto.description,
  specialization: dto.specialization,
  detectedSpecialization: dto.detected_specialization,
  gameVersion: dto.game_version,
  race: dto.race,
  gender: dto.gender,
  weaponTypes: [...dto.weapon_types],
  hasHealWeapon: dto.has_heal_weapon,
  keyStats: dto.key_stats.map((entry) => ({ ...entry })),
  ratingCount: dto.rating_count,
  ratingAverage: dto.rating_avg,
  publishedAt: dto.published_at,
  contentUpdatedAt: dto.content_updated_at,
  author:
    dto.author_id !== null && dto.author_name !== null
      ? { dreadcastId: dto.author_id, name: dto.author_name }
      : null,
  stats: dto.stats ? toStats(dto.stats) : null,
  isMine: dto.is_mine,
  isFavorite: dto.is_favorite,
});

export const toReviewDomain = (dto: Review): CommunityReview => ({
  id: dto.id,
  stars: dto.stars,
  createdAt: dto.created_at,
  updatedAt: dto.updated_at,
  reviewer: { dreadcastId: dto.reviewer_id, name: dto.reviewer_name },
  isMine: dto.is_mine,
  outdated: dto.outdated,
});

export const toDetailDomain = (
  dto: DecodedBuildDetail,
): CommunityBuildDetailData => ({
  summary: toSummaryDomain(dto.summary),
  content: dto.content
    ? { snapshot: dto.content.snapshot, stats: toStats(dto.content.stats) }
    : null,
  locked: dto.locked,
  isSubscriber: dto.is_subscriber,
  myReview: dto.my_review ? toReviewDomain(dto.my_review) : null,
});

export const toMyPublicationDomain = (
  dto: MyPublicationDto,
): MyPublication => ({
  id: dto.id,
  title: dto.title,
  description: dto.description,
  specialization: dto.specialization,
  sourceSlot: dto.source_slot === null ? null : String(dto.source_slot),
  gameVersion: dto.game_version,
  ratingCount: dto.rating_count,
  ratingAverage: dto.rating_avg,
  publishedAt: dto.published_at,
  contentUpdatedAt: dto.content_updated_at,
  frozen: dto.frozen,
});

export const toShowcaseDomain = (dto: ShowcaseResponse): CommunityShowcase => ({
  figures: {
    builds: dto.figures.builds,
    authors: dto.figures.authors,
    thisWeek: dto.figures.this_week,
  },
  builds: dto.builds.map((build) => ({
    id: build.id,
    title: build.title,
    specialization: build.specialization,
    detectedSpecialization: build.detected_specialization,
    gameVersion: build.game_version,
    race: build.race,
    gender: build.gender,
    weaponTypes: [...build.weapon_types],
    hasHealWeapon: build.has_heal_weapon,
    keyStats: build.key_stats.map((entry) => ({ ...entry })),
    ratingCount: build.rating_count,
    ratingAverage: build.rating_avg,
    publishedAt: build.published_at,
    contentUpdatedAt: build.content_updated_at,
  })),
});

export const toMetaDomain = (dto: MetaResponse): CommunityMeta => ({
  currentVersion: dto.current_version,
  versions: dto.versions.map((version) => ({
    code: version.code,
    label: version.label,
    releasedAt: version.released_at,
    isCurrent: version.is_current,
  })),
});

export const toRecommendationsDomain = (
  dto: RecommendationsResponse,
): CommunityRecommendations => ({
  items: dto.items.map((item) => ({
    ...toSummaryDomain(item),
    similarity: item.similarity,
  })),
  strategy: dto.strategy,
});
