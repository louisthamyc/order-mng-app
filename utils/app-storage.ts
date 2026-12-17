import AsyncStorage from "@react-native-async-storage/async-storage";

const NAME_KEY = "user_name";
const EMAIL_KEY = "user_email";
const ROLE_KEY = "user_role";
const PHONE_KEY = "user_phone";

export type StoredProfile = {
  name: string;
  phone_number: string;
  role: string;
};

export const appStorage = {
  async setName(name: string) {
    await AsyncStorage.setItem(NAME_KEY, name);
  },
  async getName() {
    return AsyncStorage.getItem(NAME_KEY);
  },
  async getEmail() {
    return AsyncStorage.getItem(EMAIL_KEY);
  },
  async setEmail(email: string) {
    await AsyncStorage.setItem(EMAIL_KEY, email);
  },
  async getRole() {
    return AsyncStorage.getItem(ROLE_KEY);
  },
  async setRole(role: string) {
    await AsyncStorage.setItem(ROLE_KEY, role);
  },
  async getPhone() {
    return AsyncStorage.getItem(PHONE_KEY);
  },
  async setPhone(phone: string) {
    await AsyncStorage.setItem(PHONE_KEY, phone);
  },
  async saveProfile({ name, phone_number, role }: StoredProfile) {
    await AsyncStorage.multiSet([
      [NAME_KEY, name ?? ""],
      [PHONE_KEY, phone_number ?? ""],
      [ROLE_KEY, role ?? ""],
    ]);
  },
  async clearProfile() {
    await AsyncStorage.multiRemove([NAME_KEY, EMAIL_KEY, ROLE_KEY, PHONE_KEY]);
  },
};
