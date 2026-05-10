import { Toaster } from "@/components/ui/sonner";
import LocalAccountManagement from "./pages/LocalAccountManagement";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Scheduling from "./pages/Scheduling";
import Attendance from "./pages/Attendance";
import Employees from "./pages/Employees";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";
import InsuranceQuery from "./pages/InsuranceQuery";
import LeaveManagement from "./pages/LeaveManagement";
import SalaryManagement from "./pages/SalaryManagement";
import InsuranceManagement from "./pages/InsuranceManagement";
import BackupManagement from "./pages/BackupManagement";

function Router() {
  // make sure to consider if you need authentication for certain routes
  return (
    <Switch>
      <Route path={"/login"} component={Login} />
      <Route path={"/dashboard"} component={Dashboard} />
      <Route path={"/scheduling"} component={Scheduling} />
      <Route path={"/attendance"} component={Attendance} />
      <Route path={"/employees"} component={Employees} />
      <Route path={"/reports"} component={Reports} />
      <Route path={"/settings"} component={Settings} />
      <Route path={"/insurance-query"} component={InsuranceQuery} />
      <Route path={"/insurance-management"} component={InsuranceManagement} />
      <Route path={"/leave-management"} component={LeaveManagement} />
      <Route path={"/salary"} component={SalaryManagement} />
      <Route path={"/local-accounts"} component={LocalAccountManagement} />
      <Route path={"/backup"} component={BackupManagement} />
      <Route path={"/"} component={Login} />
      <Route path={"/404"} component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider
        defaultTheme="light"
      >
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
