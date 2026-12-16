import { SiGithub, SiLinkedin } from "@icons-pack/react-simple-icons";
import { Mail, Phone } from "lucide-react";
import { type ReactElement } from "react";

type IntroLinkInfo = {
  link: string;
  element: () => ReactElement;
};

export default function Intro() {
  const introLinkInfo: IntroLinkInfo[] = [
    {
      link: "https://github.com/raian621",
      element: () => <SiGithub />,
    },
    {
      link: "https://www.linkedin.com/in/ryan-z-bell",
      element: () => <SiLinkedin />,
    },
    {
      link: "mailto:ryanzbell@proton.me",
      element: () => <Mail />,
    },
    {
      link: "tel:628-292-7655",
      element: () => <Phone />,
    },
  ];

  return (
    <div className="flex flex-col gap-4 py-4">
      <h1 className="text-4xl">Ryan Bell</h1>
      {/* yapping */}
      <p>
        Software Engineer at Google working on YouTube Commerce Revenue, with
        experience in big data ETL pipelines, automation, cloud computing,
        machine learning, and full-stack software development. Graduated with
        honors from the University of North Texas with a Bachelor&apos;s in
        Computer Science.
      </p>
      <div className="flex gap-4 justify-center">
        {introLinkInfo.map((info, idx) => {
          const { link, element: LinkIcon } = info;
          const target = !link.startsWith("tel") && !link.startsWith("mailto") ? "_blank" : undefined;

          return (
            <a
              key={`intro-link-${idx}`}
              href={link}
              target={target}
              className="dark:hover:text-slate-300 hover:text-slate-500"
            >
              <LinkIcon />
            </a>
          );
        })}
      </div>
    </div>
  );
}
