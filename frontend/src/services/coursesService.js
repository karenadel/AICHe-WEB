// ============================================================
// COURSES SERVICE (backend-backed)
// Maps CourseOut / CoursePartOut from /api/courses to the
// existing frontend course view model.
// ============================================================

import {
  addCoursePartRequest,
  completeCoursePartRequest,
  createCourseRequest,
  deleteCoursePartRequest,
  deleteCourseRequest,
  getCourseRequest,
  listCoursePartsRequest,
  listCoursesRequest,
  updateCourseRequest,
} from './coursesApi';

export const DEFAULT_COURSE_IMAGE =
  'https://loop-media.co/wp-content/uploads/2025/01/Complete-Guide-to-Web-Development-and-Design.jpg';

export const PART_TYPE_LABELS = {
  lecture: 'Lecture',
  task: 'Task',
  quiz: 'Quiz',
  final_exam: 'Final Exam',
};

export function mapPartFromApi(part) {
  if (!part) return null;
  return {
    id: part.id,
    courseId: part.course_id,
    title: part.title,
    type: PART_TYPE_LABELS[part.type] || part.type,
    rawType: part.type,
    orderIndex: part.order_index,
    contentUrl: part.content_url || '',
  };
}

export function mapCourseFromApi(course) {
  if (!course) return null;
  const parts = Array.isArray(course.parts) ? course.parts.map(mapPartFromApi) : [];
  return {
    id: course.id,
    name: course.title,
    description: course.description || '',
    instructor: course.instructor || '',
    level: course.level || 'Beginner',
    duration: course.duration || 'Self-paced',
    students: Number(course.students) || 0,
    image: course.image_url || DEFAULT_COURSE_IMAGE,
    imageUrl: course.image_url || '',
    parts,
  };
}

export function coursePayloadFromForm(form) {
  const payload = {
    title: form.name.trim(),
    description: form.description.trim(),
    instructor: form.instructor.trim(),
  };
  const image = (form.image || '').trim();
  payload.image_url = image || null;
  payload.level = form.level || 'Beginner';
  payload.duration = (form.duration || '').trim() || 'Self-paced';
  return payload;
}

export async function listCourses() {
  const data = await listCoursesRequest();
  return Array.isArray(data) ? data.map(mapCourseFromApi) : [];
}

export async function createCourse(form) {
  return mapCourseFromApi(await createCourseRequest(coursePayloadFromForm(form)));
}

export async function getCourseById(courseId) {
  return mapCourseFromApi(await getCourseRequest(courseId));
}

export async function updateCourse(courseId, form) {
  return mapCourseFromApi(await updateCourseRequest(courseId, coursePayloadFromForm(form)));
}

export async function deleteCourse(courseId) {
  return deleteCourseRequest(courseId);
}

export async function listCourseParts(courseId) {
  const data = await listCoursePartsRequest(courseId);
  return Array.isArray(data) ? data.map(mapPartFromApi) : [];
}

export async function addCoursePart(courseId, { title, type, order_index, content_url }) {
  const payload = {
    title,
    type,
    order_index,
    content_url: content_url || null,
  };
  return mapPartFromApi(await addCoursePartRequest(courseId, payload));
}

export async function deleteCoursePart(courseId, partId) {
  return deleteCoursePartRequest(courseId, partId);
}

export async function completeCoursePart(courseId, partId) {
  return completeCoursePartRequest(courseId, partId);
}
