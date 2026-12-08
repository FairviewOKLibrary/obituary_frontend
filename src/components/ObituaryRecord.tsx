"use client";
import MainSiteLink from "@/components/MainSiteLink";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import type { Obituary } from "@/lib/obituaries";
import { getObituary } from "@/lib/obituary-api";
import { ArrowLeftIcon, BookIcon, CalendarIcon, ExternalIcon } from "@/components/Icons";
import styles from "@/styles/record.module.scss";

type RecordState = { status: "loading" | "missing" | "unavailable" } | { status: "ready"; record: Obituary };
export default function ObituaryRecord({ id }: { id: string }) {
  const [state, setState] = useState<RecordState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setState({ status: "loading" });
    getObituary(id, controller.signal).then(record => {
      if (!controller.signal.aborted) setState(record ? { status: "ready", record } : { status: "missing" });
    }).catch(() => {
      if (!controller.signal.aborted) setState({ status: "unavailable" });
    });
    return () => controller.abort();
  }, [id, attempt]);
  useEffect(() => {
    if (state.status === "ready") document.title = `${state.record.person} | Fairview City Library Obituary Collection`;
  }, [state]);
  if (state.status !== "ready") {
    const loading = state.status === "loading";
    const missing = state.status === "missing";
    return <div className={styles.page}><main className={styles.main}>
      <MainSiteLink/><br/><Link href="/" className={styles.back}><ArrowLeftIcon size={16}/> Return to the collection</Link>
      <div className={styles.unavailable} role={loading ? "status" : "alert"} aria-live="polite"><BookIcon size={34}/>
        <h1>{loading ? "Loading record…" : missing ? "Record not found" : "Record temporarily unavailable"}</h1>
        <p>{loading ? "Retrieving this obituary from the collection." : missing ? "This record is no longer available in the obituary collection." : "We couldn’t load this record right now. Please try again or return to the obituary collection."}</p>
        {!loading && !missing && <button type="button" className={styles.retry} onClick={() => setAttempt(value => value + 1)}>Try again →</button>}
      </div></main></div>;
  }
  const { record } = state;
  const hasImage = record.thumbnail && record.thumbnail.startsWith("https://");
  return <div className={styles.page}>
    <header className={styles.header}><div className={styles.headerInner}><Link href="/" className={styles.brand}><BookIcon size={27}/><span>FAIRVIEW CITY LIBRARY</span></Link><Link href="/#records" className={styles.headerLink}>Explore the collection</Link><MainSiteLink/></div></header>
    <main className={styles.main}>
      <Link href="/#records" className={styles.back}><ArrowLeftIcon size={16}/> Back to obituary collection</Link>
      <article className={styles.record}>
        <div className={styles.heading}>
          <div className={styles.portrait}>{hasImage ? <Image src={record.thumbnail!} alt="" width={138} height={166} unoptimized /> : <BookIcon size={45}/>}</div>
          <div><span className={styles.eyebrow}>{record.source === "db" ? "LIBRARY ARCHIVE RECORD" : "FUNERAL HOME NOTICE"}</span><h1>{record.person}</h1>{(record.birth || record.death) && <p className={styles.dates}><CalendarIcon size={18}/>{record.birth || "Birth date unknown"} — {record.death || "Death date unknown"}</p>}</div>
        </div>
        {(record.maiden_name || record.location) && <dl className={styles.facts}>{record.maiden_name && <div><dt>Maiden name</dt><dd>{record.maiden_name}</dd></div>}{record.location && <div><dt>Location</dt><dd>{record.location}</dd></div>}</dl>}
        <section className={styles.about}><h2>About this record</h2><p>{record.text || "No additional obituary text is currently available for this record."}</p></section>
        <div className={styles.actions}>{record.link && <a href={record.link} className={styles.original} target="_blank" rel="noopener noreferrer">Read the original notice <ExternalIcon size={17}/></a>}<Link href="/#search" className={styles.browse}>Search more records →</Link></div>
      </article>
      <div className={styles.note}><BookIcon size={24}/><p>This information is presented as part of the Fairview City Library local history collection. Dates and details may differ between sources.</p></div>
    </main>
    <footer className={styles.footer}>FAIRVIEW CITY LIBRARY <span>·</span> STORIES REMEMBERED, HISTORY PRESERVED</footer>
  </div>;
}
