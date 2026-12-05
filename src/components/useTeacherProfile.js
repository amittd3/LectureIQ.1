import { useContext } from "react";
import TeacherProfileContext from "./TeacherProfileContext";

function useTeacherProfile() {
  const context = useContext(TeacherProfileContext);
  if (!context) {
    throw new Error("useTeacherProfile must be used within a TeacherProfileProvider");
  }
  return context;
}

export default useTeacherProfile;
