// utils/storage.ts
import AsyncStorage from "@react-native-async-storage/async-storage";

export const appStorage = {
  async setName(name: string) {
    await AsyncStorage.setItem("user_name", name);
  },
  async getName() {
    return AsyncStorage.getItem("user_name");
  },
  async getEmail() {
    return AsyncStorage.getItem("user_email");
  },
  async setEmail(email: string) {
    await AsyncStorage.setItem("user_email", email);
  },
  async getRole() {
    return AsyncStorage.getItem("user_role");
  },
  async setRole(role: string) {
    await AsyncStorage.setItem("user_role", role);
  },
};
