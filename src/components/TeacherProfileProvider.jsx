import { useEffect, useMemo, useState } from "react";
import TeacherProfileContext from "./TeacherProfileContext";

const defaultProfile = {
  name: "Teacher",
  email: "teacher@lectureiq.edu",
  role: "Faculty",
};

function TeacherProfileProvider({ children }) {
  const [profile, setProfile] = useState(() => {
    const savedProfile = window.localStorage.getItem("lectureiq-teacher-profile");
    return savedProfile ? { ...defaultProfile, ...JSON.parse(savedProfile) } : defaultProfile;
  });

  useEffect(() => {
    window.localStorage.setItem("lectureiq-teacher-profile", JSON.stringify(profile));
  }, [profile]);

  const value = useMemo(
    () => ({
      profile,
      updateProfile: (nextProfile) => setProfile(nextProfile),
    }),
    [profile]
  );

  return (
    <TeacherProfileContext.Provider value={value}>
      {children}
    </TeacherProfileContext.Provider>
  );
}

export default TeacherProfileProvider;
