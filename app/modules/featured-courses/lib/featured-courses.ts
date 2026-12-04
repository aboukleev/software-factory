import { count, desc, eq, inArray } from "drizzle-orm";
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import * as schema from "~/db/schema";
import { CourseStatus, courses, lessons, modules, users } from "~/db/schema";

export type Db = BetterSQLite3Database<typeof schema>;

export const FEATURED_COURSE_LIMIT = 4;

function lessonCounts(database: Db, courseIds: number[]) {
  const rows = database
    .select({
      courseId: modules.courseId,
      lessons: count(lessons.id),
    })
    .from(modules)
    .leftJoin(lessons, eq(lessons.moduleId, modules.id))
    .where(inArray(modules.courseId, courseIds))
    .groupBy(modules.courseId)
    .all();

  return new Map(rows.map((row) => [row.courseId, row.lessons]));
}

export function getFeaturedCourses(
  database: Db,
  limit = FEATURED_COURSE_LIMIT
) {
  const featured = database
    .select({
      id: courses.id,
      title: courses.title,
      slug: courses.slug,
      description: courses.description,
      coverImageUrl: courses.coverImageUrl,
      instructorName: users.name,
    })
    .from(courses)
    .innerJoin(users, eq(courses.instructorId, users.id))
    .where(eq(courses.status, CourseStatus.Published))
    .orderBy(desc(courses.createdAt))
    .limit(limit)
    .all();

  const counts = lessonCounts(
    database,
    featured.map((course) => course.id)
  );

  return featured.map((course) => ({
    ...course,
    lessonCount: counts.get(course.id) ?? 0,
  }));
}

export type FeaturedCourse = ReturnType<typeof getFeaturedCourses>[number];

export function countPublishedCourses(database: Db) {
  const [row] = database
    .select({ count: count() })
    .from(courses)
    .where(eq(courses.status, CourseStatus.Published))
    .all();

  return row.count;
}
