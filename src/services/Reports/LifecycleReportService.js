import axios from "@utils/axios";

export const getRecruitmentReport = async (params = {}) => {
  const response = await axios.get("/reports/lifecycle/recruitment", { params });
  return response.data;
};

export const getResignationReport = async (params = {}) => {
  const response = await axios.get("/reports/lifecycle/resignation", { params });
  return response.data;
};

export const getBirthdayReport = async (params = {}) => {
  const response = await axios.get("/reports/lifecycle/birthday", { params });
  return response.data;
};
