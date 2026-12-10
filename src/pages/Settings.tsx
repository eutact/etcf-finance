import { Link } from "react-router-dom";
import {
  Users,
  SlidersHorizontal,
  Settings2,
  History,
  CircleHelp,
  Tags,
  Info,
} from "lucide-react";
import { useFinance } from "../app/context";
import { can } from "../domain/permissions";
import { PageHeader } from "../components/ui";
export function Settings() {
  const { user } = useFinance();
  const items = [
    {
      to: "/about",
      icon: Info,
      title: "About this application",
      text: "Version, improvements, bug fixes and application information.",
    },
    ...(can(user, "admin")
      ? [
          {
            to: "/settings/users",
            icon: Users,
            title: "Users & roles",
            text: "Approve ETCF accounts and manage access.",
          },
          {
            to: "/settings/rates",
            icon: SlidersHorizontal,
            title: "Rates",
            text: "Set Mass offering and intention suggestions with an effective date.",
          },
          {
            to: "/settings/categories",
            icon: Tags,
            title: "Categories",
            text: "Maintain the purposes used for expenses and detailed records.",
          },
        ]
      : []),
    ...(can(user, "audit")
      ? [
          {
            to: "/settings/audit",
            icon: History,
            title: "Audit history",
            text: "Review important changes without changing the original history.",
          },
        ]
      : []),
    {
      to: "/settings/system",
      icon: Settings2,
      title: "System settings",
      text: "Organization details, financial year and integration readiness.",
    },
    {
      to: "/help",
      icon: CircleHelp,
      title: "Help & FAQs",
      text: "Quick answers about monthly Masses, payments and receipt photos.",
    },
  ];
  return (
    <>
      <PageHeader
        title="Settings"
        description="Occasional administration, kept out of your monthly workflow."
      />
      <div className="settings-menu">
        {items.map((item) => (
          <Link to={item.to} key={item.to}>
            <item.icon size={23} />
            <span>
              <h2>{item.title}</h2>
              <p>{item.text}</p>
            </span>
          </Link>
        ))}
      </div>
    </>
  );
}
