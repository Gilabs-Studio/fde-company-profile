import { LandingPage } from "@/routes/LandingPage";
import { RequestsPage } from "@/routes/RequestsPage";
import { ReleasesPage } from "@/routes/releases/ReleasesPage";
import { ReleaseDetailPage } from "@/routes/releases/ReleaseDetailPage";
import { BillingPage } from "@/routes/BillingPage";
import { HomePage } from "@/routes/HomePage";
import { SchedulePage } from "@/routes/SchedulePage";
import { WorkspacePage } from "@/routes/WorkspacePage";
import { AssetsPage } from "@/routes/AssetsPage";
import { ClientsPage } from "@/routes/ClientsPage";
import { ClientDetailPage } from "@/routes/ClientDetailPage";
import { TeamPage } from "@/routes/TeamPage";
import { AccountPage } from "@/routes/AccountPage";
import { FeedbackPage } from "@/routes/FeedbackPage";
import { AdminFeedbackPage } from "@/routes/AdminFeedbackPage";
import { NotificationsPage } from "@/routes/NotificationsPage";
import { LoginPage } from "@/routes/auth/LoginPage";

export const routes = [
  { path: "/", element: LandingPage },
  { path: "dashboard", element: HomePage },
  { path: "schedule", element: SchedulePage },
  { path: "clients", element: ClientsPage },
  { path: "clients/:id", element: ClientDetailPage },
  { path: "workspace", element: WorkspacePage },
  { path: "assets", element: AssetsPage },
  { path: "requests", element: RequestsPage },
  { path: "backlog", element: RequestsPage },
  { path: "releases", element: ReleasesPage },
  { path: "releases/:id", element: ReleaseDetailPage },
  { path: "billing", element: BillingPage },
  { path: "team", element: TeamPage },
  { path: "account", element: AccountPage },
  { path: "feedback", element: FeedbackPage },
  { path: "admin/feedback", element: AdminFeedbackPage },
  { path: "notifications", element: NotificationsPage },
  { path: "login", element: LoginPage },
];
