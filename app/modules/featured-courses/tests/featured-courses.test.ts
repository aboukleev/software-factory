import { describe, it, expect, beforeEach } from "vitest";
import { eq } from "drizzle-orm";
import { createTestDb, seedBaseData, type TestDb } from "~/test/setup";
import * as schema from "~/db/schema";
import { CourseStatus } from "~/db/schema";
import { markdown } from "~/lib/text";
import { createFeaturedCourses, FEATURED_COURSE_LIMIT } from "../index.server";

let db: TestDb;
let categoryId: number;
let instructorId: number;
let baseCourseId: number;
let courseNumber: number;

beforeEach(() => {
  db = createTestDb();
  const base = seedBaseData(db);
  categoryId = base.category.id;
  instructorId = base.instructor.id;
  baseCourseId = base.course.id;
  courseNumber = 0;

  // Keep the seeded course out of the way so each test's dates are the only
  // ordering signal.
  db.update(schema.courses)
    .set({ createdAt: "2020-01-01T00:00:00.000Z" })
    .where(eq(schema.courses.id, baseCourseId))
    .run();
});

function addCourse(
  title: string,
  {
    status = CourseStatus.Published,
    createdAt,
  }: { status?: CourseStatus; createdAt: string }
) {
  courseNumber += 1;
  return db
    .insert(schema.courses)
    .values({
      title,
      slug: `featured-${courseNumber}`,
      description: `${title} description`,
      salesCopy: markdown(title),
      instructorId,
      categoryId,
      status,
      createdAt,
    })
    .returning()
    .get();
}

function date(day: number) {
  return new Date(Date.UTC(2026, 0, day)).toISOString();
}

describe("featured courses", () => {
  it("shows the four newest published courses, newest first", () => {
    addCourse("Oldest", { createdAt: date(1) });
    addCourse("Third", { createdAt: date(3) });
    addCourse("Newest", { createdAt: date(5) });
    addCourse("Second", { createdAt: date(4) });
    addCourse("Fourth", { createdAt: date(2) });
    addCourse("Draft", {
      createdAt: date(6),
      status: CourseStatus.Draft,
    });

    const titles = createFeaturedCourses(db)
      .list()
      .map((course) => course.title);

    expect(titles).toEqual(["Newest", "Second", "Third", "Fourth"]);
    expect(titles).toHaveLength(FEATURED_COURSE_LIMIT);
  });

  it("returns every published course when there are fewer than four", () => {
    addCourse("Only one", { createdAt: date(1) });

    const courses = createFeaturedCourses(db).list();

    expect(courses.map((course) => course.title)).toEqual([
      "Only one",
      "Test Course",
    ]);
  });

  it("shows nothing when no course is published", () => {
    db.update(schema.courses)
      .set({ status: CourseStatus.Draft })
      .where(eq(schema.courses.id, baseCourseId))
      .run();

    expect(createFeaturedCourses(db).list()).toEqual([]);
    expect(createFeaturedCourses(db).publishedCount()).toBe(0);
  });

  it("counts the lessons in each featured course", () => {
    const course = addCourse("With lessons", { createdAt: date(1) });
    const firstModule = db
      .insert(schema.modules)
      .values({ courseId: course.id, title: "First", position: 1 })
      .returning()
      .get();
    const secondModule = db
      .insert(schema.modules)
      .values({ courseId: course.id, title: "Second", position: 2 })
      .returning()
      .get();

    db.insert(schema.lessons)
      .values([
        { moduleId: firstModule.id, title: "One", position: 1 },
        { moduleId: firstModule.id, title: "Two", position: 2 },
        { moduleId: secondModule.id, title: "Three", position: 1 },
      ])
      .run();

    const featured = createFeaturedCourses(db)
      .list()
      .find((entry) => entry.id === course.id);

    expect(featured?.lessonCount).toBe(3);
  });

  it("counts every published course, not only the featured ones", () => {
    addCourse("One", { createdAt: date(1) });
    addCourse("Two", { createdAt: date(2) });
    addCourse("Three", { createdAt: date(3) });
    addCourse("Draft", {
      createdAt: date(4),
      status: CourseStatus.Draft,
    });

    expect(createFeaturedCourses(db).publishedCount()).toBe(4);
  });
});
