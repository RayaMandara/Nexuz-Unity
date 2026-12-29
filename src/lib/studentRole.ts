export const HOMEROOM_ROLE = "wali_kelas";

export function isHomeroomTeacher(person: {
  role?: string;
  is_teacher?: boolean;
}) {
  return person.role === HOMEROOM_ROLE || person.is_teacher === true;
}

// Keep older readers working, but take the role solely from the dropdown.
export function roleFields(role = "siswa") {
  return { role, is_teacher: role === HOMEROOM_ROLE };
}
