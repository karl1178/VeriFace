import React from "react";
import { createRoot } from "react-dom/client";
import AttendancePage from "./pages/AttendancePage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import ManageEmployeesPage from "./pages/ManageEmployeesPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import SignupPage from "./pages/SignupPage.jsx";
import SettingsPage from "./pages/SettingsPage.jsx";
import AttendanceHistoryPage from "./pages/AttendanceHistoryPage.jsx";
import EmployeePerformancePage from "./pages/EmployeePerformancePage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import { apiRequest } from "./api.js";
import "./index.css";

const routes = {
  "/dashboard": DashboardPage,
  "/scanner": AttendancePage,
  "/attendance": AttendanceHistoryPage,
  "/performance": EmployeePerformancePage,
  "/register": RegisterPage,
  "/manage": ManageEmployeesPage,
  "/login": LoginPage,
  "/reset-password": LoginPage,
  "/reset-password/code": LoginPage,
  "/reset-password/new": LoginPage,
  "/signup": SignupPage,
  "/settings": SettingsPage,
};
const path = window.location.pathname === "/" ? "/scanner" : window.location.pathname;

if (path !== window.location.pathname) {
  window.history.replaceState(null, "", path);
}

async function bootstrap() {
  const recoveryStep = {
    "/reset-password": "email",
    "/reset-password/code": "code",
    "/reset-password/new": "password",
  }[path];
  let recoveryStatus;

  if (path === "/login" || path === "/signup" || recoveryStep) {
    try {
      await apiRequest("/api/auth/me");
      window.location.replace("/dashboard");
      return;
    } catch {
      // Authentication pages remain accessible.
    }
  } else {
    try {
      await apiRequest("/api/auth/me");
    } catch {
      window.location.replace("/login");
      return;
    }
  }

  if (recoveryStep === "code" || recoveryStep === "password") {
    try {
      recoveryStatus = await apiRequest("/api/auth/recovery/status");
    } catch {
      window.location.replace("/reset-password");
      return;
    }
    if (!recoveryStatus.email) {
      window.location.replace("/reset-password");
      return;
    }
    if (recoveryStep === "password" && !recoveryStatus.verified) {
      window.location.replace("/reset-password/code");
      return;
    }
  }

  const Page = routes[path];
  createRoot(document.getElementById("root")).render(
    <React.StrictMode>
      <Page recoveryStep={recoveryStep} recoveryStatus={recoveryStatus} />
    </React.StrictMode>,
  );
}

if (!routes[path]) {
  createRoot(document.getElementById("root")).render(
    <React.StrictMode>
      <NotFoundPage />
    </React.StrictMode>,
  );
} else {
  bootstrap();
}
