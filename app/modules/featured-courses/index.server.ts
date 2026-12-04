import { db } from "~/db";
import {
  countPublishedCourses,
  FEATURED_COURSE_LIMIT,
  getFeaturedCourses,
  type Db,
} from "./lib/featured-courses";

export { FEATURED_COURSE_LIMIT };
export type { FeaturedCourse } from "./lib/featured-courses";

/**
 * The home page's Featured Courses, bound to a database. The app uses
 * `featuredCourses`, which reads the app database; tests build their own
 * against a test database.
 */
export function createFeaturedCourses(database: Db) {
  return {
    /**
     * The newest published courses, four by default, with their lesson
     * counts. A draft never appears, and a short catalogue returns what it
     * has rather than padding the row with empty cards.
     */
    list() {
      return getFeaturedCourses(database);
    },

    /**
     * Every published course, not just the featured few, for the home page's
     * "Available Courses" count.
     */
    publishedCount() {
      return countPublishedCourses(database);
    },
  };
}

export const featuredCourses = /* @__PURE__ */ createFeaturedCourses(db);
