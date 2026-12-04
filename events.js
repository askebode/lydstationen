// ============================================================
//  Lydstationen — konverteringer og event-måling
//
//  Selve Google-tagget (gtag.js) indlæses direkte i <head> på
//  hver side — se "Google tag (gtag.js)"-blokken. Det er Googles
//  anbefalede opsætning og gør, at Googles "Test dit website"
//  kan finde tagget.
//
//  Denne fil indeholder KUN konverteringer og events.
//
//  Filen hedder bevidst ikke "analytics.js": mange annonce-
//  blokkere blokerer automatisk filer med det navn.
// ============================================================

// ── KONVERTERINGS-LABELS (fra Google Ads) ───────────────────
var ADS_CALL_LABEL = 'AW-17942137784/ULonCI_l0tscELiXvetC'; // Klik for at ringe
var ADS_FORM_LABEL = 'AW-17942137784/f9yYCNmq1fYbELiXvetC'; // Indsend kundeformular
// ────────────────────────────────────────────────────────────

// gtag defineres i <head>. Hvis tagget er blokeret, må siden
// ikke fejle — derfor denne sikre wrapper.
function track(name, params) {
    if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
}

// Sidesti sendes med på konverteringer, så det kan ses i GA4
// hvilken side der skabte henvendelsen.
function sidesti() {
    return (location.pathname || '/') + (location.search || '');
}

// Bemærk: der sendes bevidst INGEN 'value' med herfra.
// Værdien sættes på hver konvertering inde i Google Ads
// (Mål → Konverteringer → vælg handlingen → Værdi), så den kan
// justeres uden at ændre koden. Sender tagget en værdi, vinder
// den nemlig over den, der er sat i Google Ads.
function adsConversion(sendTo) {
    if (!sendTo || sendTo.indexOf('XXXX') !== -1) return;
    track('conversion', { send_to: sendTo });
}

// ── Event-måling ────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', function () {

    // Klik på telefon-links (tap-to-call) → KONVERTERING (opkald)
    //   dækker også den mobile "Ring nu"-bjælke, da den er et tel:-link.
    document.querySelectorAll('a[href^="tel:"]').forEach(function (link) {
        link.addEventListener('click', function () {
            track('opkald', {
                event_category: 'kontakt',
                event_label: link.getAttribute('href'),
                page_path: sidesti()
            });
            adsConversion(ADS_CALL_LABEL);
        });
    });

    // Klik på email-links (mailto:) → engagement
    document.querySelectorAll('a[href^="mailto:"]').forEach(function (link) {
        link.addEventListener('click', function () {
            track('email_klik', { event_category: 'kontakt', page_path: sidesti() });
        });
    });

    // Klik på SMS-links → engagement.
    //   Bevidst sit eget navn: det ville være misvisende at lægge sms
    //   ind under 'opkald' eller 'email_klik', og de tre importerede
    //   hændelser skal stå urørt. Skal importeres særskilt i Google Ads,
    //   hvis den skal tælle som konvertering.
    document.querySelectorAll('a[href^="sms:"]').forEach(function (link) {
        link.addEventListener('click', function () {
            track('sms_klik', { event_category: 'kontakt', page_path: sidesti() });
        });
    });

    // Klik på "Book pakke"-knapper → engagement (hvilken pakke)
    document.querySelectorAll('[data-pakke]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            track('vaelg_pakke', {
                event_category: 'udlejning',
                event_label: btn.dataset.pakke
            });
        });
    });

    // Forsøg på at indsende formular → engagement (før svar)
    document.querySelectorAll('form').forEach(function (form) {
        form.addEventListener('submit', function () {
            track('formular_forsoeg', { event_category: 'kontakt' });
        });
    });

    // Scroll-dybde → engagement (hvor langt folk læser)
    var marks = [25, 50, 75, 90];
    var hit = {};
    window.addEventListener('scroll', function () {
        var doc = document.documentElement;
        var scrolled = doc.scrollTop + doc.clientHeight;
        var pct = doc.scrollHeight > 0 ? (scrolled / doc.scrollHeight) * 100 : 0;
        marks.forEach(function (m) {
            if (!hit[m] && pct >= m) {
                hit[m] = true;
                track('scroll_dybde', {
                    event_category: 'engagement',
                    event_label: m + '%'
                });
            }
        });
    }, { passive: true });
});

// ── KONVERTERING: booking/formular sendt ────────────────────
//  Fyres FØRST når Formspree svarer OK (se script.js), så vi
//  ikke tæller mislykkede eller afbrudte indsendelser med.
document.addEventListener('lydstationen:booking-success', function () {
    track('generate_lead', { event_category: 'kontakt', page_path: sidesti() });
    adsConversion(ADS_FORM_LABEL);
});

// ── Mislykket indsendelse ───────────────────────────────────
//  IKKE en konvertering. Formålet er at gøre tabte henvendelser
//  synlige i GA4: svarer Formspree ikke OK, er mailen måske
//  alligevel nået frem, uden at generate_lead er fyret. Uden
//  denne hændelse sker det lydløst.
document.addEventListener('lydstationen:booking-error', function (e) {
    var d = (e && e.detail) || {};
    track('formular_fejl', {
        event_category: 'kontakt',
        event_label: d.status ? String(d.status) : 'netvaerk',
        page_path: sidesti()
    });
});
