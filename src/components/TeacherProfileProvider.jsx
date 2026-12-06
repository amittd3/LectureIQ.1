import { useEffect, useMemo, useState } from "react";
import TeacherProfileContext from "./TeacherProfileContext";
import useAuth from "./useAuth";

const defaultProfile = {
  name: "Teacher",
  email: "",
  role: "Faculty",
};

function TeacherProfileProvider({ children }) {
  const { teacher } = useAuth();
  const [localProfile, setLocalProfile] = useState(() => {
    const savedProfile = window.localStorage.getItem("lectureiq-teacher-profile");
    return savedProfile ? { ...defaultProfile, ...JSON.parse(savedProfile) } : defaultProfile;
  });
  const [profileOverride, setProfileOverride] = useState(null);
  const profile = useMemo(() => {
    if (!teacher) return localProfile;
    const savedOverride = profileOverride?.email === teacher.email
      ? profileOverride.profile
      : {};
    return {
      name: teacher.full_name,
      email: teacher.email,
      role: teacher.department,
      ...savedOverride,
    };
  }, [teacher, localProfile, profileOverride]);

  useEffect(() => {
    window.localStorage.setItem("lectureiq-teacher-profile", JSON.stringify(profile));
  }, [profile]);

  const value = useMemo(
    () => ({
      profile,
      updateProfile: (nextProfile) => {
        if (teacher) {
          setProfileOverride({ email: teacher.email, profile: nextProfile });
        } else {
          setLocalProfile(nextProfile);
        }
      },
    }),
    [profile, teacher]
  );

  return (
    <TeacherProfileContext.Provider value={value}>
      {children}
    </TeacherProfileContext.Provider>
  );
}

export default TeacherProfileProvider;
