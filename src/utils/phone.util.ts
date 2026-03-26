const normalizedPhoneNumber = (phone: string) => {
  return phone.replace(/\D/g, "");
};
