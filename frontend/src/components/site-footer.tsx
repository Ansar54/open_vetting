import Link from "next/link";
import { GithubIcon } from "./github-icon";
import { LogoMark } from "./logo";

const repo = "https://github.com/Ansar54/open_vetting";

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div className="flex items-center gap-2.5">
          <LogoMark className="h-6 w-6" />
          <span>Open Vetting. Open source skills assessments for hiring teams.</span>
        </div>
        <div className="flex items-center gap-6">
          <Link href="/#features" className="hover:text-ink">Features</Link>
          <Link href="/#engineering" className="hover:text-ink">Engineering</Link>
          <a href={repo} className="inline-flex items-center gap-1.5 hover:text-ink">
            <GithubIcon /> Source
          </a>
        </div>
      </div>
    </footer>
  );
}
