"use client";

import { type MouseEvent } from "react";
import Link from "next/link";

export default function Landing() {
  function handleClick(event: MouseEvent<HTMLDivElement>) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest<HTMLElement>("button, a");
    if (!button) return;
    const filter = button.dataset.mapFilter;
    if (filter) {
      const root = event.currentTarget;
      root.querySelectorAll<HTMLElement>(".map-filter-btn").forEach((node) => {
        const active = node === button;
        node.classList.toggle("bg-primary", active);
        node.classList.toggle("text-on-primary", active);
        node.classList.toggle("bg-surface-container-lowest", !active);
        node.classList.toggle("border", !active);
        node.classList.toggle("border-outline-variant", !active);
        node.classList.toggle("text-on-surface", !active);
        node.setAttribute("aria-pressed", String(active));
      });
      root.querySelectorAll<HTMLElement>(".map-pin").forEach((pin) => {
        pin.hidden = filter !== "all" && pin.dataset.pinType !== filter;
      });
      return;
    }
    if (button.dataset.pinType) {
      const root = event.currentTarget;
      const values = { "map-detail-title": button.dataset.pinTitle,
        "map-detail-meta": button.dataset.pinMeta,
        "map-detail-badge": button.dataset.pinBadge };
      Object.entries(values).forEach(([id, value]) => {
        const el = root.querySelector("#" + id);
        if (el) el.textContent = value || "";
      });
      return;
    }

  }
  return (
    <div className="ann-landing bg-surface text-on-surface font-body antialiased" onClick={handleClick}>


  <div className="min-h-screen flex flex-col" data-stitch-vh="min-h-screen===min-h-screen">

    
    <header className="sticky top-0 z-40 bg-surface border-b border-outline-variant">
      <div className="max-w-7xl mx-auto px-gutter-lg min-h-20 py-3 flex flex-wrap items-center justify-between gap-gutter-md">
        <a href="#home" className="flex items-center gap-gutter-sm shrink-0">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-primary text-on-primary">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M12 3C7.5 3 4 6.5 4 11C4 15.5 7.5 19 12 19C16.5 19 20 15.5 20 11" stroke="currentColor" strokeWidth="2" strokeLinecap="round"></path>
              <path d="M12 19V21M8 21H16" stroke="currentColor" strokeWidth="2" strokeLinecap="round"></path>
              <path d="M13 4C16.5 4 19.5 6.8 20 10.5C16.5 10.5 13.5 7.7 13 4Z" fill="#68A84F"></path>
            </svg>
          </span>
          <div className="flex flex-col">
            <span data-design-text-token="title-lg" className="font-headline text-title-lg text-on-surface leading-none">AnnSankalp</span>
            <span data-design-text-token="label-sm" className="font-label text-label-sm text-on-surface-variant">A commitment against hunger</span>
          </div>
        </a>

        <nav aria-label="Primary navigation" className="flex items-center gap-gutter-md order-last w-full overflow-x-auto whitespace-nowrap lg:order-none lg:w-auto">
          <a href="#home" data-design-text-token="label-lg" className="font-label text-label-lg text-primary hover:text-on-surface transition-colors duration-state-change">Home</a>
          <a href="#about" data-design-text-token="label-lg" className="font-label text-label-lg text-on-surface-variant hover:text-primary transition-colors duration-state-change">About Us</a>
          <a href="#how-it-works" data-design-text-token="label-lg" className="font-label text-label-lg text-on-surface-variant hover:text-primary transition-colors duration-state-change">How It Works</a>
          <a href="#impact" data-design-text-token="label-lg" className="font-label text-label-lg text-on-surface-variant hover:text-primary transition-colors duration-state-change">Our Impact</a>
          <a href="#ways-to-donate" data-design-text-token="label-lg" className="font-label text-label-lg text-on-surface-variant hover:text-primary transition-colors duration-state-change">Get Involved</a>
          <a href="#sponsor" className="font-label text-label-lg text-primary">Sponsor</a>
          <a href="#contact" data-design-text-token="label-lg" className="font-label text-label-lg text-on-surface-variant hover:text-primary transition-colors duration-state-change">Contact</a>
        </nav>

        <div className="flex items-center gap-gutter-sm shrink-0">
          
          <Link href="/login" data-component-id="button-secondary" data-component-type="button" data-component-variant="secondary" className="inline-flex items-center justify-center gap-gutter-sm px-5 py-2.5 rounded-full bg-surface-container-lowest text-primary border border-primary font-label text-label-lg hover:bg-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors duration-state-change ease-state-change">
            <span data-design-text-token="label-lg">Login</span>
          </Link>
          
          <Link href="/donate-food" data-component-id="button-primary" data-component-type="button" data-component-variant="primary" className="inline-flex items-center justify-center gap-gutter-sm px-5 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-lg shadow-sm hover:opacity-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors duration-state-change ease-state-change">
            <span data-design-text-token="label-lg">Donate Food</span>
          </Link>
        </div>
      </div>
    </header>

    <main className="flex-1">
      
      <section id="home" className="relative overflow-hidden py-section-lg">
        
        <svg className="pointer-events-none absolute -top-16 -right-16 w-96 h-96 text-secondary opacity-10" viewBox="0 0 200 200" fill="currentColor" aria-hidden="true">
          <path d="M160 20C110 20 65 55 45 105C25 155 45 185 95 185C145 185 180 140 180 90C180 55 172 32 160 20Z"></path>
        </svg>
        <svg className="pointer-events-none absolute bottom-0 left-8 w-56 h-56 text-primary opacity-5" viewBox="0 0 200 200" fill="currentColor" aria-hidden="true">
          <path d="M30 160C30 100 75 45 140 35C165 31 180 48 176 74C166 135 110 175 50 175C38 175 30 169 30 160Z"></path>
        </svg>

        <div className="relative max-w-7xl mx-auto px-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              
              <span data-component-id="badge-success" data-component-type="badge" data-component-variant="success" role="status" className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm border border-outline-variant">
                <span className="material-symbols-outlined text-sm" aria-hidden="true">eco</span>
                <span data-design-text-token="label-sm">Intelligent Food Redistribution Ecosystem</span>
              </span>
              <span data-design-text-token="label-sm" className="px-3 py-1 rounded-full bg-surface-container text-on-surface-variant font-label text-label-sm">Zero-Waste Logistics</span>
            </div>

            
            <h1 data-component-id="typography-display" data-component-type="typography" data-component-variant="display" data-design-text-token="display-lg" className="font-headline text-display-lg-mobile sm:text-display-lg text-on-surface text-balance">Food should fill plates, not landfills.</h1>

            
            <p data-component-id="typography-body" data-component-type="typography" data-component-variant="body" data-design-text-token="body-lg" className="font-body text-body-lg text-on-surface-variant text-pretty max-w-prose">AnnSankalp unites hotels, wedding caterers, and households with verified NGOs, rescue volunteers, and sponsors—solving surplus allocation, quality screening, reusable packaging, and last-mile delivery tracking.</p>

            <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
              
              <Link href="/donate-food" data-component-id="button-with-icon" data-component-type="button" data-component-variant="with-icon" className="inline-flex items-center justify-center gap-gutter-sm px-7 py-4 rounded-full border-2 border-transparent bg-primary text-on-primary font-label text-label-lg shadow-md hover:-translate-y-0.5 hover:opacity-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-transform duration-state-change ease-state-change">
                <span className="material-symbols-outlined text-xl" aria-hidden="true">volunteer_activism</span>
                <span data-design-text-token="label-lg">Donate Food</span>
              </Link>

              
              <Link href="/join-ngo" data-component-id="button-secondary" data-component-type="button" data-component-variant="secondary" className="inline-flex items-center justify-center gap-gutter-sm px-6 py-4 rounded-full bg-surface-container-lowest text-primary border-2 border-primary font-label text-label-lg hover:bg-primary-container hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-transform duration-state-change ease-state-change">
                <span className="material-symbols-outlined text-xl" aria-hidden="true">diversity_3</span>
                <span data-design-text-token="label-lg">Join as NGO</span>
              </Link>

              
              <Link href="/join-rescue" data-component-id="button-accent" data-component-type="button" data-component-variant="secondary" className="inline-flex items-center justify-center gap-gutter-sm px-6 py-4 rounded-full border-2 border-transparent bg-accent text-on-accent font-label text-label-lg shadow-sm hover:-translate-y-0.5 hover:opacity-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent transition-transform duration-state-change ease-state-change">
                <span className="material-symbols-outlined text-xl" aria-hidden="true">local_shipping</span>
                <span data-design-text-token="label-lg">Become a Rescue Partner</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative rounded-xl overflow-hidden border border-outline-variant bg-surface-container-lowest shadow-md">
              <img src="/annsankalp/brand-donor.webp" alt="Volunteers and chefs packing nutritious surplus food into hygienic stainless steel containers" className="w-full h-[280px] sm:h-[480px] object-cover" />
              <div className="p-gutter-lg bg-surface-container-lowest border-t border-outline-variant flex items-center justify-between gap-gutter-md">
                <div className="flex items-center gap-gutter-sm">
                  <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-secondary-container text-on-secondary-container">
                    <span className="material-symbols-outlined text-xl" aria-hidden="true">verified_user</span>
                  </span>
                  <div>
                    <p data-design-text-token="label-lg" className="font-label text-label-lg text-on-surface">Digital Food Quality Passport</p>
                    <p data-design-text-token="body-sm" className="font-body text-body-sm text-on-surface-variant">Preparation details, risk screening &amp; delivery records</p>
                  </div>
                </div>
                <span data-design-text-token="label-sm" className="px-3 py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">Traceable</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      
      <section id="impact" className="py-section-sm bg-primary text-on-primary">
        <div className="max-w-7xl mx-auto px-gutter-lg flex flex-col gap-gutter-lg">
          <div className="flex flex-wrap items-center justify-between gap-gutter-md">
            <div>
              <h2 data-design-text-token="headline-md" className="font-headline text-headline-md text-on-primary">Measured social &amp; environmental impact</h2>
              <p data-design-text-token="body-sm" className="font-body text-body-sm text-primary-container">Illustrative redistribution metrics for the hackathon prototype.</p>
            </div>
            <span data-design-text-token="label-sm" className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-lowest text-primary font-label text-label-sm">
              <span className="material-symbols-outlined text-sm" aria-hidden="true">info</span>
              <span>Demo Content · Sample Statistics</span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
            <div className="p-gutter-lg rounded-lg bg-surface-container-lowest text-on-surface flex flex-col gap-gutter-sm hover:-translate-y-0.5 transition-transform duration-state-change">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center justify-center w-11 h-11 rounded-md bg-primary-container text-primary">
                  <span className="material-symbols-outlined text-2xl" aria-hidden="true">restaurant</span>
                </span>
                <span data-design-text-token="label-sm" className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm">Demo</span>
              </div>
              <p data-count="142850" data-suffix="+" data-design-text-token="display-md" className="font-headline text-display-md text-on-surface tabular-nums">142,850+</p>
              <p data-design-text-token="label-lg" className="font-label text-label-lg text-on-surface-variant">Meals Rescued</p>
            </div>
            <div className="p-gutter-lg rounded-lg bg-surface-container-lowest text-on-surface flex flex-col gap-gutter-sm hover:-translate-y-0.5 transition-transform duration-state-change">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center justify-center w-11 h-11 rounded-md bg-secondary-container text-on-secondary-container">
                  <span className="material-symbols-outlined text-2xl" aria-hidden="true">compost</span>
                </span>
                <span data-design-text-token="label-sm" className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm">Demo</span>
              </div>
              <p data-count="58.4" data-decimals="1" data-suffix=" T" data-design-text-token="display-md" className="font-headline text-display-md text-on-surface tabular-nums">58.4 T</p>
              <p data-design-text-token="label-lg" className="font-label text-label-lg text-on-surface-variant">Surplus Food Saved</p>
            </div>
            <div className="p-gutter-lg rounded-lg bg-surface-container-lowest text-on-surface flex flex-col gap-gutter-sm hover:-translate-y-0.5 transition-transform duration-state-change">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center justify-center w-11 h-11 rounded-md bg-primary-container text-primary">
                  <span className="material-symbols-outlined text-2xl" aria-hidden="true">diversity_3</span>
                </span>
                <span data-design-text-token="label-sm" className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm">Demo</span>
              </div>
              <p data-count="128" data-design-text-token="display-md" className="font-headline text-display-md text-on-surface tabular-nums">128</p>
              <p data-design-text-token="label-lg" className="font-label text-label-lg text-on-surface-variant">Registered NGOs</p>
            </div>
            <div className="p-gutter-lg rounded-lg bg-surface-container-lowest text-on-surface flex flex-col gap-gutter-sm hover:-translate-y-0.5 transition-transform duration-state-change">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center justify-center w-11 h-11 rounded-md bg-accent-container text-on-accent-container">
                  <span className="material-symbols-outlined text-2xl" aria-hidden="true">local_shipping</span>
                </span>
                <span data-design-text-token="label-sm" className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm">Demo</span>
              </div>
              <p data-count="4920" data-design-text-token="display-md" className="font-headline text-display-md text-on-surface tabular-nums">4,920</p>
              <p data-design-text-token="label-lg" className="font-label text-label-lg text-on-surface-variant">Successful Rescue Trips</p>
            </div>
          </div>
        </div>
      </section>

      
      <section id="how-it-works" className="py-section-lg bg-surface">
        <div className="max-w-7xl mx-auto px-gutter-lg flex flex-col gap-gutter-xl">
          <div className="flex flex-wrap items-end justify-between gap-gutter-md">
            <div className="max-w-2xl flex flex-col gap-gutter-sm">
              <h2 data-design-text-token="headline-lg" className="font-headline text-headline-lg text-on-surface text-balance">End-to-end food rescue journey</h2>
              <p data-design-text-token="body-md" className="font-body text-body-md text-on-surface-variant text-pretty">Six connected checkpoints move surplus food from kitchen counter to shelter plate with zero guesswork.</p>
            </div>
            <span data-design-text-token="label-md" className="font-label text-label-md text-primary">Donor → Quality Screening → Matching → Packaging → Rescue → Distribution</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-gutter-md items-stretch">
            <article className="bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm h-full">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-primary-container text-primary">
                <span className="material-symbols-outlined text-xl" aria-hidden="true">storefront</span>
              </span>
              <h3 data-design-text-token="title-md" className="font-headline text-title-md text-on-surface">1. Donor</h3>
              <p data-design-text-token="body-sm" className="font-body text-body-sm text-on-surface-variant">Logs surplus servings, prep time, allergens &amp; pickup window.</p>
            </article>

            <article className="bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm h-full">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-secondary-container text-on-secondary-container">
                <span className="material-symbols-outlined text-xl" aria-hidden="true">fact_check</span>
              </span>
              <h3 data-design-text-token="title-md" className="font-headline text-title-md text-on-surface">2. Quality Screening</h3>
              <p data-design-text-token="body-sm" className="font-body text-body-sm text-on-surface-variant">Preparation details and risk screening support a quality review; they do not certify food safety.</p>
            </article>

            <article className="bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm h-full">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-primary-container text-primary">
                <span className="material-symbols-outlined text-xl" aria-hidden="true">hub</span>
              </span>
              <h3 data-design-text-token="title-md" className="font-headline text-title-md text-on-surface">3. Smart Matching</h3>
              <p data-design-text-token="body-sm" className="font-body text-body-sm text-on-surface-variant">Recommends NGOs using registered demand, area and quantity.</p>
            </article>

            <article className="bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm h-full">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-secondary-container text-on-secondary-container">
                <span className="material-symbols-outlined text-xl" aria-hidden="true">inventory_2</span>
              </span>
              <h3 data-design-text-token="title-md" className="font-headline text-title-md text-on-surface">4. Packaging Bank</h3>
              <p data-design-text-token="body-sm" className="font-body text-body-sm text-on-surface-variant">Request reusable containers from the prototype packaging bank.</p>
            </article>

            <article className="bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm h-full">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-accent-container text-on-accent-container">
                <span className="material-symbols-outlined text-xl" aria-hidden="true">two_wheeler</span>
              </span>
              <h3 data-design-text-token="title-md" className="font-headline text-title-md text-on-surface">5. Rescue Partner</h3>
              <p data-design-text-token="body-sm" className="font-body text-body-sm text-on-surface-variant">Rescue partner collects the batch and records pickup progress.</p>
            </article>

            <article className="bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm h-full">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-primary-container text-primary">
                <span className="material-symbols-outlined text-xl" aria-hidden="true">verified</span>
              </span>
              <h3 data-design-text-token="title-md" className="font-headline text-title-md text-on-surface">6. Distribution</h3>
              <p data-design-text-token="body-sm" className="font-body text-body-sm text-on-surface-variant">NGO records delivery and containers can enter the return cycle.</p>
            </article>
          </div>
        </div>
      </section>

      
      <section id="rescue-map" className="py-section-lg bg-surface-container-low border-y border-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-lg flex flex-col gap-gutter-lg">
          <div className="flex flex-wrap items-end justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center gap-gutter-sm">
                <h2 data-design-text-token="headline-lg" className="font-headline text-headline-lg text-on-surface">Food rescue network map</h2>
                <span data-design-text-token="label-sm" className="px-3 py-1 rounded-full bg-surface-container text-on-surface-variant font-label text-label-sm">Demo Map · Sample Locations</span>
              </div>
              <p data-design-text-token="body-md" className="font-body text-body-md text-on-surface-variant">Explore sample food donations, NGO shelters and rescue partners.</p>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-xs" role="group" aria-label="Filter map pins">
              <button type="button" data-map-filter="all" className="map-filter-btn px-4 py-2 rounded-full bg-primary text-on-primary font-label text-label-md">All Pins</button>
              <button type="button" data-map-filter="donation" className="map-filter-btn px-4 py-2 rounded-full bg-surface-container-lowest border border-outline-variant text-on-surface font-label text-label-md">Food Donations</button>
              <button type="button" data-map-filter="ngo" className="map-filter-btn px-4 py-2 rounded-full bg-surface-container-lowest border border-outline-variant text-on-surface font-label text-label-md">NGOs</button>
              <button type="button" data-map-filter="rescue" className="map-filter-btn px-4 py-2 rounded-full bg-surface-container-lowest border border-outline-variant text-on-surface font-label text-label-md">Rescue Partners</button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
            
            <div className="lg:col-span-8 relative rounded-xl overflow-hidden border border-outline-variant bg-surface-container-lowest min-h-[380px]">
              
              <svg className="w-full h-[380px] block" viewBox="0 0 800 380" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                <rect width="800" height="380" fill="#FBF2E1"></rect>
                <path d="M0 95 H800 M0 195 H800 M0 295 H800 M160 0 V380 M360 0 V380 M560 0 V380 M700 0 V380" stroke="#EADCC3" strokeWidth="2"></path>
                <path d="M60 350 Q260 220 420 200 T760 70" stroke="#DCE5DD" strokeWidth="8" fill="none" strokeLinecap="round"></path>
                <path d="M180 125 L380 155 L520 250" stroke="#174B35" strokeWidth="2.5" strokeDasharray="6 6" fill="none"></path>
                <circle cx="180" cy="125" r="28" fill="#68A84F" fillOpacity="0.16"></circle>
                <circle cx="520" cy="250" r="32" fill="#174B35" fillOpacity="0.12"></circle>
              </svg>

              
              <button type="button" data-pin-type="donation" data-pin-title="Saffron Courtyard Hotel (Demo)" data-pin-meta="45 servings · Vegetable Pulao &amp; Dal · Pickup 90m" data-pin-badge="Available Donation" className="map-pin absolute top-[26%] left-[18%] flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary text-on-secondary shadow-md font-label text-label-sm hover:scale-105 transition-transform duration-state-change">
                <span className="material-symbols-outlined text-base" aria-hidden="true">restaurant</span>
                <span>45 Meals</span>
              </button>

              <button type="button" data-pin-type="donation" data-pin-title="Hearthstone Bakehouse (Demo)" data-pin-meta="60 servings · Whole-Wheat Loaves · Urgent 45m" data-pin-badge="Urgent Donation" className="map-pin absolute top-[58%] left-[28%] flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-accent text-on-accent shadow-md font-label text-label-sm hover:scale-105 transition-transform duration-state-change">
                <span className="material-symbols-outlined text-base" aria-hidden="true">bakery_dining</span>
                <span>60 Loaves</span>
              </button>

              <button type="button" data-pin-type="rescue" data-pin-title="Rohan K. — Rescue Partner (Demo)" data-pin-meta="E-Cargo Van · 80 kg capacity · En route 1.2 km" data-pin-badge="Active Volunteer" className="map-pin absolute top-[38%] left-[46%] flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container-lowest border-2 border-accent text-on-surface shadow-md font-label text-label-sm hover:scale-105 transition-transform duration-state-change">
                <span className="material-symbols-outlined text-base text-warning" aria-hidden="true">local_shipping</span>
                <span>Rescue #14</span>
              </button>

              <button type="button" data-pin-type="ngo" data-pin-title="Asha Kiran Shelter (Demo)" data-pin-meta="Daily need: 120 meals · 82% fulfilled · Accepts Veg" data-pin-badge="Verified NGO" className="map-pin absolute top-[62%] left-[64%] flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary text-on-primary shadow-md font-label text-label-sm hover:scale-105 transition-transform duration-state-change">
                <span className="material-symbols-outlined text-base" aria-hidden="true">home_work</span>
                <span>Asha Kiran</span>
              </button>

              <button type="button" data-pin-type="ngo" data-pin-title="Nayi Roshni Kitchen (Demo)" data-pin-meta="Daily need: 90 meals · 60% fulfilled · 2.9 km away" data-pin-badge="Verified NGO" className="map-pin absolute top-[22%] left-[72%] flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary text-on-primary shadow-md font-label text-label-sm hover:scale-105 transition-transform duration-state-change">
                <span className="material-symbols-outlined text-base" aria-hidden="true">soup_kitchen</span>
                <span>Nayi Roshni</span>
              </button>
            </div>

            
            <aside className="lg:col-span-4 bg-surface-container-lowest rounded-xl border border-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span id="map-detail-badge" data-design-text-token="label-sm" className="px-3 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm">Available Donation</span>
                  <span data-design-text-token="label-sm" className="font-label text-label-sm text-on-surface-variant">Click pins to inspect</span>
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <h3 id="map-detail-title" data-design-text-token="headline-sm" className="font-headline text-headline-sm text-on-surface">Saffron Courtyard Hotel (Demo)</h3>
                  <p id="map-detail-meta" data-design-text-token="body-md" className="font-body text-body-md text-on-surface-variant">45 servings · Vegetable Pulao &amp; Dal · Pickup 90m</p>
                </div>
                <div className="p-gutter-md rounded-lg bg-surface-container-low border border-outline-variant flex flex-col gap-gutter-xs">
                  <p data-design-text-token="label-md" className="font-label text-label-md text-on-surface">Network Legend</p>
                  <div className="flex flex-wrap gap-gutter-md text-body-sm text-on-surface-variant">
                    <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-secondary"></span>Donations</span>
                    <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-primary"></span>NGOs</span>
                    <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-accent"></span>Rescue Partners</span>
                  </div>
                </div>
              </div>
              <Link href="/donate-food" className="w-full py-3 rounded-full bg-primary text-on-primary font-label text-label-lg hover:opacity-95 transition-opacity duration-state-change">Find NGO Matches</Link>
            </aside>
          </div>
        </div>
      </section>

      
      <section id="about" className="py-section-lg bg-surface">
        <div className="max-w-7xl mx-auto px-gutter-lg flex flex-col gap-gutter-xl">
          <div className="max-w-2xl flex flex-col gap-gutter-sm">
            <h2 data-design-text-token="headline-lg" className="font-headline text-headline-lg text-on-surface text-balance">Eight innovations powering reliable food rescue</h2>
            <p data-design-text-token="body-md" className="font-body text-body-md text-on-surface-variant text-pretty">Purpose-built technology that eliminates waste, verifies chain of custody, and respects every stakeholder's time.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
            <article className="bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-lg shadow-sm hover:border-primary transition-colors duration-state-change flex flex-col gap-gutter-sm h-full">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-primary-container text-primary">
                <span className="material-symbols-outlined text-xl" aria-hidden="true">hub</span>
              </span>
              <h3 data-design-text-token="title-md" className="font-headline text-title-md text-on-surface">Smart NGO Demand Matching</h3>
              <p data-design-text-token="body-sm" className="font-body text-body-sm text-on-surface-variant">Recommends shelters according to registered demand, quantity and area.</p>
            </article>

            <article className="bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-lg shadow-sm hover:border-primary transition-colors duration-state-change flex flex-col gap-gutter-sm h-full">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-secondary-container text-on-secondary-container">
                <span className="material-symbols-outlined text-xl" aria-hidden="true">psychology</span>
              </span>
              <h3 data-design-text-token="title-md" className="font-headline text-title-md text-on-surface">AI-Assisted Quality Screening</h3>
              <p data-design-text-token="body-sm" className="font-body text-body-sm text-on-surface-variant">Flags prep-time and storage risks early (traceability screening, not a safety certificate).</p>
            </article>

            <article className="bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-lg shadow-sm hover:border-primary transition-colors duration-state-change flex flex-col gap-gutter-sm h-full">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-primary-container text-primary">
                <span className="material-symbols-outlined text-xl" aria-hidden="true">qr_code_2</span>
              </span>
              <h3 data-design-text-token="title-md" className="font-headline text-title-md text-on-surface">Digital Food Quality Passport</h3>
              <p data-design-text-token="body-sm" className="font-body text-body-sm text-on-surface-variant">Digital record of donor-provided food details and screening information.</p>
            </article>

            <article className="bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-lg shadow-sm hover:border-primary transition-colors duration-state-change flex flex-col gap-gutter-sm h-full">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-secondary-container text-on-secondary-container">
                <span className="material-symbols-outlined text-xl" aria-hidden="true">recycling</span>
              </span>
              <h3 data-design-text-token="title-md" className="font-headline text-title-md text-on-surface">Smart Reusable Packaging Bank</h3>
              <p data-design-text-token="body-sm" className="font-body text-body-sm text-on-surface-variant">Prototype reusable container inventory, requests, allocations and returns.</p>
            </article>

            <article className="bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-lg shadow-sm hover:border-primary transition-colors duration-state-change flex flex-col gap-gutter-sm h-full">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-accent-container text-on-accent-container">
                <span className="material-symbols-outlined text-xl" aria-hidden="true">volunteer_activism</span>
              </span>
              <h3 data-design-text-token="title-md" className="font-headline text-title-md text-on-surface">Volunteer Rescue Network</h3>
              <p data-design-text-token="body-sm" className="font-body text-body-sm text-on-surface-variant">Rescue partner profiles and delivery coordination help address transport gaps.</p>
            </article>

            <article className="bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-lg shadow-sm hover:border-primary transition-colors duration-state-change flex flex-col gap-gutter-sm h-full">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-primary-container text-primary">
                <span className="material-symbols-outlined text-xl" aria-hidden="true">call_split</span>
              </span>
              <h3 data-design-text-token="title-md" className="font-headline text-title-md text-on-surface">Smart Split Donations</h3>
              <p data-design-text-token="body-sm" className="font-body text-body-sm text-on-surface-variant">Allows multiple smaller NGOs to claim partial quantities from large event surpluses.</p>
            </article>

            <article className="bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-lg shadow-sm hover:border-primary transition-colors duration-state-change flex flex-col gap-gutter-sm h-full">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-accent-container text-on-accent-container">
                <span className="material-symbols-outlined text-xl" aria-hidden="true">pin</span>
              </span>
              <h3 data-design-text-token="title-md" className="font-headline text-title-md text-on-surface">Delivery Confirmation</h3>
              <p data-design-text-token="body-sm" className="font-body text-body-sm text-on-surface-variant">Records pickup and final NGO delivery status; dual-OTP verification is a planned enhancement.</p>
            </article>

            <article className="bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-lg shadow-sm hover:border-primary transition-colors duration-state-change flex flex-col gap-gutter-sm h-full">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-secondary-container text-on-secondary-container">
                <span className="material-symbols-outlined text-xl" aria-hidden="true">eco</span>
              </span>
              <h3 data-design-text-token="title-md" className="font-headline text-title-md text-on-surface">Zero Waste Diversion</h3>
              <p data-design-text-token="body-sm" className="font-body text-body-sm text-on-surface-variant">Demonstrates potential social and environmental impact using clearly labeled sample metrics.</p>
            </article>
          </div>
        </div>
      </section>

      
      <section id="ways-to-donate" className="py-section-lg bg-surface-container-low border-y border-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-lg flex flex-col gap-gutter-xl">
          <div className="max-w-2xl flex flex-col gap-gutter-sm">
            <h2 data-design-text-token="headline-lg" className="font-headline text-headline-lg text-on-surface">Three Ways to Donate</h2>
            <p data-design-text-token="body-md" className="font-body text-body-md text-on-surface-variant">Tailored intake workflows for recurring hospitality kitchens, large celebrations, and individual households.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
            <article className="bg-surface-container-lowest rounded-xl border border-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-lg h-full">
              <div className="flex flex-col gap-gutter-sm">
                <span className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-primary-container text-primary">
                  <span className="material-symbols-outlined text-2xl" aria-hidden="true">hotel</span>
                </span>
                <h3 data-design-text-token="headline-sm" className="font-headline text-headline-sm text-on-surface">Restaurants &amp; Hotels</h3>
                <p data-design-text-token="body-md" className="font-body text-body-md text-on-surface-variant">Register your kitchen, list surplus food and request reusable containers.</p>
              </div>
              <Link href="/donate-food" data-design-text-token="label-lg" className="inline-flex items-center gap-1 font-label text-label-lg text-primary hover:underline">
                <span>Register Kitchen</span>
                <span className="material-symbols-outlined text-lg" aria-hidden="true">arrow_forward</span>
              </Link>
            </article>

            <article className="bg-surface-container-lowest rounded-xl border border-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-lg h-full">
              <div className="flex flex-col gap-gutter-sm">
                <span className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-accent-container text-on-accent-container">
                  <span className="material-symbols-outlined text-2xl" aria-hidden="true">celebration</span>
                </span>
                <h3 data-design-text-token="headline-sm" className="font-headline text-headline-sm text-on-surface">Weddings &amp; Events</h3>
                <p data-design-text-token="body-md" className="font-body text-body-md text-on-surface-variant">Dispatch high-volume banquet surpluses with Smart Split Donations across multiple nearby shelters.</p>
              </div>
              <Link href="/donate-food" data-design-text-token="label-lg" className="inline-flex items-center gap-1 font-label text-label-lg text-primary hover:underline">
                <span>Plan Event Rescue</span>
                <span className="material-symbols-outlined text-lg" aria-hidden="true">arrow_forward</span>
              </Link>
            </article>

            <article className="bg-surface-container-lowest rounded-xl border border-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-lg h-full">
              <div className="flex flex-col gap-gutter-sm">
                <span className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-secondary-container text-on-secondary-container">
                  <span className="material-symbols-outlined text-2xl" aria-hidden="true">lunch_dining</span>
                </span>
                <h3 data-design-text-token="headline-sm" className="font-headline text-headline-sm text-on-surface">Individual Packaged Donors</h3>
                <p data-design-text-token="body-md" className="font-body text-body-md text-on-surface-variant">Donate eligible sealed, unexpired packaged food items.</p>
              </div>
              <Link href="/donate-food" data-design-text-token="label-lg" className="inline-flex items-center gap-1 font-label text-label-lg text-primary hover:underline">
                <span>Donate Packaged Food</span>
                <span className="material-symbols-outlined text-lg" aria-hidden="true">arrow_forward</span>
              </Link>
            </article>
          </div>
        </div>
      </section>

      
      <section className="py-section-lg bg-surface">
        <div className="max-w-7xl mx-auto px-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <div className="lg:col-span-5 flex flex-col gap-gutter-md">
            <h2 data-design-text-token="headline-lg" className="font-headline text-headline-lg text-on-surface text-balance">More Than Just Food Donation</h2>
            <p data-design-text-token="body-md" className="font-body text-body-md text-on-surface-variant text-pretty">Most surplus food goes to waste not from lack of generosity, but because logistics, containers, and safety doubts get in the way. AnnSankalp engineers all three out of the equation.</p>
            <div className="rounded-xl overflow-hidden border border-outline-variant bg-surface-container-lowest mt-gutter-sm">
              <img src="/annsankalp/brand-ngo.webp" alt="Volunteers serving warm meals in a sunlit community dining hall" className="w-full h-64 object-cover" />
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col gap-gutter-md">
            <div className="p-gutter-lg rounded-xl bg-surface-container-lowest border border-outline-variant flex items-start gap-gutter-md">
              <span className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-primary-container text-primary shrink-0">
                <span className="material-symbols-outlined text-2xl" aria-hidden="true">inventory_2</span>
              </span>
              <div className="flex flex-col gap-1">
                <h3 data-design-text-token="title-lg" className="font-headline text-title-lg text-on-surface">Solving Packaging Costs</h3>
                <p data-design-text-token="body-md" className="font-body text-body-md text-on-surface-variant">Our prototype packaging bank supports reusable container requests and returns, designed to reduce extra packaging costs.</p>
              </div>
            </div>

            <div className="p-gutter-lg rounded-xl bg-surface-container-lowest border border-outline-variant flex items-start gap-gutter-md">
              <span className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-accent-container text-on-accent-container shrink-0">
                <span className="material-symbols-outlined text-2xl" aria-hidden="true">route</span>
              </span>
              <div className="flex flex-col gap-1">
                <h3 data-design-text-token="title-lg" className="font-headline text-title-lg text-on-surface">Solving Transportation Difficulties</h3>
                <p data-design-text-token="body-md" className="font-body text-body-md text-on-surface-variant">When an NGO lacks a vehicle, nearby Rescue Partners can be matched based on cargo capacity, pickup urgency, and container return routes.</p>
              </div>
            </div>

            <div className="p-gutter-lg rounded-xl bg-surface-container-lowest border border-outline-variant flex items-start gap-gutter-md">
              <span className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-secondary-container text-on-secondary-container shrink-0">
                <span className="material-symbols-outlined text-2xl" aria-hidden="true">verified_user</span>
              </span>
              <div className="flex flex-col gap-1">
                <h3 data-design-text-token="title-lg" className="font-headline text-title-lg text-on-surface">Solving Food Quality Risks</h3>
                <p data-design-text-token="body-md" className="font-body text-body-md text-on-surface-variant">Donor-provided preparation details and screening flags support a documented quality review. They cannot confirm food safety.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      
      <section id="donations" className="py-section-lg bg-surface-container-low border-t border-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-lg flex flex-col gap-gutter-xl">
          <div className="flex flex-wrap items-end justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center gap-gutter-sm">
                <h2 data-design-text-token="headline-lg" className="font-headline text-headline-lg text-on-surface">Food donation examples</h2>
                <span data-design-text-token="label-sm" className="px-3 py-1 rounded-full bg-surface-container text-on-surface-variant font-label text-label-sm">Demo Content</span>
              </div>
              <p data-design-text-token="body-md" className="font-body text-body-md text-on-surface-variant">Illustrative listings only. Sign in as an NGO to browse actual portal records.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
            <article className="bg-surface-container-lowest rounded-lg border border-outline-variant overflow-hidden shadow-sm flex flex-col justify-between h-full">
              <div>
                <img src="/annsankalp/image_3.png" alt="Vegetable pulao and dal tadka in stainless steel catering trays" className="w-full h-48 object-cover" />
                <div className="p-gutter-lg flex flex-col gap-gutter-sm">
                  <header className="flex items-start justify-between gap-gutter-sm">
                    <div>
                      <h3 data-design-text-token="title-lg" className="font-headline text-title-lg text-on-surface">Vegetable Pulao &amp; Dal</h3>
                      <p data-design-text-token="body-sm" className="font-body text-body-sm text-on-surface-variant">Saffron Courtyard Hotel (Demo)</p>
                    </div>
                    <span data-design-text-token="label-sm" className="px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm shrink-0">Available</span>
                  </header>
                  <p data-design-text-token="body-sm" className="font-body text-body-sm text-on-surface-variant tabular-nums">45 servings (18 kg) · Pure Veg · Prepared 40m ago</p>
                </div>
              </div>
              <footer className="px-gutter-lg py-gutter-md border-t border-outline-variant flex items-center justify-between gap-gutter-sm">
                <span data-design-text-token="label-md" className="font-label text-label-md text-on-surface-variant tabular-nums">2.4 km · 90m window</span>
                <Link href="/join-ngo" className="px-4 py-2 rounded-full bg-primary text-on-primary font-label text-label-md hover:opacity-95 transition-opacity duration-state-change">Browse Donations</Link>
              </footer>
            </article>

            <article className="bg-surface-container-lowest rounded-lg border border-outline-variant overflow-hidden shadow-sm flex flex-col justify-between h-full">
              <div>
                <img src="/annsankalp/image_4.png" alt="Fresh whole-wheat bread loaves and multigrain buns in reusable crate" className="w-full h-48 object-cover" />
                <div className="p-gutter-lg flex flex-col gap-gutter-sm">
                  <header className="flex items-start justify-between gap-gutter-sm">
                    <div>
                      <h3 data-design-text-token="title-lg" className="font-headline text-title-lg text-on-surface">Whole-Wheat Loaves</h3>
                      <p data-design-text-token="body-sm" className="font-body text-body-sm text-on-surface-variant">Hearthstone Bakehouse (Demo)</p>
                    </div>
                    <span data-design-text-token="label-sm" className="px-2.5 py-1 rounded-full bg-accent-container text-on-accent-container font-label text-label-sm shrink-0">Urgent · 45m</span>
                  </header>
                  <p data-design-text-token="body-sm" className="font-body text-body-sm text-on-surface-variant tabular-nums">60 servings (14 kg) · Nut-free · Reusable Crate</p>
                </div>
              </div>
              <footer className="px-gutter-lg py-gutter-md border-t border-outline-variant flex items-center justify-between gap-gutter-sm">
                <span data-design-text-token="label-md" className="font-label text-label-md text-on-surface-variant tabular-nums">1.8 km · 45m window</span>
                <Link href="/join-ngo" className="px-4 py-2 rounded-full bg-primary text-on-primary font-label text-label-md hover:opacity-95 transition-opacity duration-state-change">Browse Donations</Link>
              </footer>
            </article>

            <article className="bg-surface-container-lowest rounded-lg border border-outline-variant overflow-hidden shadow-sm flex flex-col justify-between h-full">
              <div>
                <img src="/annsankalp/image_5.png" alt="Fresh paneer curry, rotis, and jeera rice in sealed containers" className="w-full h-48 object-cover" />
                <div className="p-gutter-lg flex flex-col gap-gutter-sm">
                  <header className="flex items-start justify-between gap-gutter-sm">
                    <div>
                      <h3 data-design-text-token="title-lg" className="font-headline text-title-lg text-on-surface">Paneer Lababdar &amp; Rotis</h3>
                      <p data-design-text-token="body-sm" className="font-body text-body-sm text-on-surface-variant">Lotus Grand Banquets (Demo)</p>
                    </div>
                    <span data-design-text-token="label-sm" className="px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm shrink-0">Split Eligible</span>
                  </header>
                  <p data-design-text-token="body-sm" className="font-body text-body-sm text-on-surface-variant tabular-nums">120 servings (42 kg) · Veg · Hot Box 64°C</p>
                </div>
              </div>
              <footer className="px-gutter-lg py-gutter-md border-t border-outline-variant flex items-center justify-between gap-gutter-sm">
                <span data-design-text-token="label-md" className="font-label text-label-md text-on-surface-variant tabular-nums">3.1 km · 2h window</span>
                <Link href="/join-ngo" className="px-4 py-2 rounded-full bg-primary text-on-primary font-label text-label-md hover:opacity-95 transition-opacity duration-state-change">Browse Donations</Link>
              </footer>
            </article>
          </div>
        </div>
      </section>

      
      <section className="py-section-sm bg-surface border-t border-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <h2 data-design-text-token="title-lg" className="font-headline text-title-lg text-on-surface">Frontend Motion &amp; Micro-Interaction Specifications</h2>
            <span data-design-text-token="label-sm" className="px-3 py-1 rounded-full bg-surface-container text-on-surface-variant font-label text-label-sm">Implementation Guide</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
            <div className="p-gutter-md rounded-lg bg-surface-container-lowest border border-outline-variant">
              <p data-design-text-token="label-lg" className="font-label text-label-lg text-primary">Scroll Reveal</p>
              <p data-design-text-token="body-sm" className="font-body text-body-sm text-on-surface-variant">IntersectionObserver: opacity 0→1, translateY 16px→0, 250ms cubic-bezier(0.2,0,0,1), 60ms stagger.</p>
            </div>
            <div className="p-gutter-md rounded-lg bg-surface-container-lowest border border-outline-variant">
              <p data-design-text-token="label-lg" className="font-label text-label-lg text-primary">Animated Counters</p>
              <p data-design-text-token="body-sm" className="font-body text-body-sm text-on-surface-variant">Ease-out cubic count-up over 700ms on viewport entry; respects prefers-reduced-motion.</p>
            </div>
            <div className="p-gutter-md rounded-lg bg-surface-container-lowest border border-outline-variant">
              <p data-design-text-token="label-lg" className="font-label text-label-lg text-primary">Hover &amp; Focus</p>
              <p data-design-text-token="body-sm" className="font-body text-body-sm text-on-surface-variant">Buttons lift -2px (150ms ease-out); cards transition border-color to Primary Forest Green.</p>
            </div>
            <div className="p-gutter-md rounded-lg bg-surface-container-lowest border border-outline-variant">
              <p data-design-text-token="label-lg" className="font-label text-label-lg text-primary">Interactive Map Pins</p>
              <p data-design-text-token="body-sm" className="font-body text-body-sm text-on-surface-variant">Filter the map by role and select a pin to explore its sample details.</p>
            </div>
          </div>
        </div>
      </section>

      
      <section className="py-section-lg bg-primary text-on-primary relative overflow-hidden">
        <svg className="pointer-events-none absolute -bottom-12 -right-12 w-72 h-72 text-secondary opacity-15" viewBox="0 0 200 200" fill="currentColor" aria-hidden="true">
          <path d="M160 20C110 20 65 55 45 105C25 155 45 185 95 185C145 185 180 140 180 90C180 55 172 32 160 20Z"></path>
        </svg>
        <div className="relative max-w-4xl mx-auto px-gutter-lg text-center flex flex-col items-center gap-gutter-lg">
          <h2 data-design-text-token="display-md" className="font-headline text-display-md text-on-primary text-balance">Join the movement to rescue every surplus meal.</h2>
          <p data-design-text-token="body-lg" className="font-body text-body-lg text-primary-container text-pretty max-w-2xl">Whether you run a hotel kitchen, manage a community shelter, or ride to deliver hope, AnnSankalp gives you the tools to act today.</p>
          <div className="flex flex-wrap items-center justify-center gap-gutter-md">
            <Link href="/donate-food" className="px-7 py-3.5 rounded-full bg-surface-container-lowest text-primary font-label text-label-lg shadow-sm hover:-translate-y-0.5 transition-transform duration-state-change">Donate Food</Link>
            <Link href="/join-ngo" className="px-7 py-3.5 rounded-full bg-secondary text-on-secondary font-label text-label-lg shadow-sm hover:-translate-y-0.5 transition-transform duration-state-change">Join as NGO</Link>
            <Link href="/join-rescue" className="px-7 py-3.5 rounded-full bg-accent text-on-accent font-label text-label-lg shadow-sm hover:-translate-y-0.5 transition-transform duration-state-change">Become a Rescue Partner</Link>
          </div>
        </div>
      </section>
      <section id="sponsor" className="py-section-lg bg-surface-container-low">
        <div className="max-w-7xl mx-auto px-gutter-lg grid md:grid-cols-2 gap-gutter-xl items-center">
          <img src="/annsankalp/brand-sponsor.webp" alt="AnnSankalp supplies and reusable containers" className="rounded-xl w-full h-80 object-cover"/>
          <div><p className="font-label text-primary">Make every rescue possible</p><h2 className="font-headline text-headline-lg mt-3">Do you want to sponsor?</h2><p className="mt-4 text-body-lg">Support the reusable packaging bank, delivery resources, insulated bags, thermometers and hygiene kits. Help restaurants donate without bearing every extra packaging cost.</p><p className="mt-4 text-body-md">Track your pledges, earn recognition and explore community impact. Demo sponsorships are not payments.</p><Link href="/join-sponsor" className="inline-flex mt-6 rounded-full bg-primary text-white px-7 py-3 font-semibold">Join as Sponsor →</Link></div>
        </div>
      </section>
    </main>

    
    <footer id="contact" className="bg-on-surface text-on-primary py-section-sm">
      <div className="max-w-7xl mx-auto px-gutter-lg grid grid-cols-1 md:grid-cols-4 gap-gutter-xl">
        <div className="md:col-span-2 flex flex-col gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-primary text-on-primary">
              <span className="material-symbols-outlined text-xl" aria-hidden="true">eco</span>
            </span>
            <span data-design-text-token="title-lg" className="font-headline text-title-lg text-on-primary">AnnSankalp</span>
          </div>
          <p data-design-text-token="body-sm" className="font-body text-body-sm text-primary-container max-w-md">A commitment against hunger. Intelligent surplus food redistribution connecting hospitality donors, verified NGOs, rescue volunteers, and sponsors.</p>
          <p data-design-text-token="label-sm" className="font-label text-label-sm text-accent">Designed &amp; developed by Purva Joshi and Siddhesh. All statistics, map pins and listings are demonstration content.</p>
        </div>

        <div className="flex flex-col gap-gutter-sm">
          <h3 data-design-text-token="title-md" className="font-headline text-title-md text-on-primary">Quick Links</h3>
          <ul className="flex flex-col gap-gutter-xs">
            <li><a href="#about" data-design-text-token="body-sm" className="font-body text-body-sm text-primary-container hover:underline">Innovations</a></li>
            <li><a href="#how-it-works" data-design-text-token="body-sm" className="font-body text-body-sm text-primary-container hover:underline">Rescue Journey</a></li>
            <li><a href="#rescue-map" data-design-text-token="body-sm" className="font-body text-body-sm text-primary-container hover:underline">Rescue Map</a></li>
            <li><a href="#ways-to-donate" data-design-text-token="body-sm" className="font-body text-body-sm text-primary-container hover:underline">Three Ways to Donate</a></li>
          </ul>
        </div>

        <div className="flex flex-col gap-gutter-sm">
          <h3 data-design-text-token="title-md" className="font-headline text-title-md text-on-primary">Contact &amp; Legal</h3>
          <ul className="flex flex-col gap-gutter-xs">
            <li data-design-text-token="body-sm" className="font-body text-body-sm text-primary-container">Contact details to be announced</li>
            <li data-design-text-token="body-sm" className="font-body text-body-sm text-primary-container tabular-nums">Hackathon prototype</li>
            <li data-design-text-token="body-sm" className="font-body text-body-sm text-primary-container">Navi Mumbai, Maharashtra (prototype service area)</li>
            <li className="pt-gutter-xs">
              <details><summary className="cursor-pointer font-label text-label-md text-on-primary">Prototype privacy notice</summary><p className="text-body-sm text-primary-container mt-2">For testing, use fictional donation and organization data. Do not enter sensitive personal information. A full production privacy policy is not yet published.</p></details>
            </li>
            <li>
              <details><summary className="cursor-pointer font-label text-label-md text-on-primary">Prototype terms</summary><p className="text-body-sm text-primary-container mt-2">This is a hackathon prototype, not a food safety certification or a real delivery or payment service.</p></details>
            </li>
            <li><Link href="/join-sponsor" className="font-label text-label-md text-on-primary hover:underline">Become a Sponsor</Link></li>
          </ul>
        </div>
      </div>
    </footer>

  </div>

  
    </div>
  );
}
