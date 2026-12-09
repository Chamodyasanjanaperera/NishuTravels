import {useLocale} from "next-intl";
import {useCopy} from "@/i18n/copy";
import {Link} from "@/i18n/navigation";
import {Instagram, Phone} from "lucide-react";
import {Brand} from "./Navbar";
import {business, displayPhone, navigation, telUrl} from "@/lib/business";

export function Footer() {
  const copy = useCopy();
  const number = new Intl.NumberFormat(useLocale(), {useGrouping: false});
  return <footer className="footer">
    <div className="wrap footer-main">
      <div><Brand /><p>{copy("Private driver-guided journeys across Sri Lanka with Nishaka — curated by Nishu Travels for couples, families and small groups.")}</p></div>
      <div>
        <h2>{copy("Explore")}</h2>
        <nav aria-label={copy("Footer navigation")} className="footer-links">
          {navigation.slice(1).map(({href,label}) => <Link key={href} href={href}>{copy(label)}</Link>)}
          <Link href="/airport-transfers">{copy("Airport Transfers")}</Link>
        </nav>
      </div>
      <div>
        <h2>{copy("Follow the journey")}</h2>
        <div className="footer-links">
          {telUrl && <a className="social" href={telUrl}><Phone size={17} aria-hidden="true" /> {displayPhone}</a>}
          <a className="social" href={business.instagram} target="_blank" rel="noopener noreferrer"><Instagram size={18} aria-hidden="true" /> {business.instagramHandle}</a>
        </div>
      </div>
    </div>
    <div className="wrap footer-bottom">
      <span>© {number.format(new Date().getFullYear())} {business.name}</span>
      <span className="footer-bottom-links">
        <Link href="/photo-credits">{copy("Photo credits")}</Link>
        <Link href="/admin">{copy("Admin")}</Link>
      </span>
    </div>
  </footer>;
}
