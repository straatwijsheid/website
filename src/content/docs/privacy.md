---
title: Privacy
description: What data Straatwijsheid collects, why, who can see it and how to have it removed.
---

*Last updated 1 January 2027 (Dutch pages).* A [summary in Dutch](/nl/privacy/) is available.

Straatwijsheid is a hobby project and an open dataset. It collects as little as possible.

## Who is responsible

Marius Strom is responsible for the data described here (the "controller" under the GDPR/AVG). To reach me, [open an issue](https://github.com/straatwijsheid/website/issues/new) or use the contribution form on the [Take part](/meedoen/) page (give an email address there if you want a reply). I do not publish a postal address.

## Visiting the site

The site is hosted on GitHub Pages. GitHub receives your IP address when you load a page, as any host does, and handles it under [its own privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).

I measure visits with [Cloudflare Web Analytics](https://www.cloudflare.com/web-analytics/). It sets no cookies and does not track you across sites or build a profile of you. I see page views, referring sites, countries, browsers and page-speed figures in aggregate. Your IP address is not stored in the statistics I see.

The map is loaded in a frame from `maps.straatwijsheid.nl`, which is also hosted on GitHub Pages. Its streets, search lists, scripts and fonts all come from that one site; it loads no scripts from other services except the visit counter above. The background map comes from OpenStreetMap's tile servers, which receive your IP address and the area you are viewing. The map keeps your view in the address bar (`#zoom/lat/lon`). It is available in English, Dutch and Frisian and starts in the language your browser asks for; that preference is read in your browser and not sent anywhere. If you pick a language yourself, your choice is saved in your browser's storage (`localStorage`) so that the map opens in it next time. It is the only thing the map saves there, and clearing your browser's site data removes it. This website has its own language selector on the pages that exist in Dutch. It works the same way: it saves a choice you make in this website's `localStorage`, and on the [map page](/map/) passes the language to the framed map.

The site uses no advertising and no social-media trackers. Your light or dark preference is kept in your browser only.

## Proposing a change or reporting a problem

On GitHub, what you write is public and governed by [GitHub's terms](https://docs.github.com/en/site-policy). For people without a GitHub account there is a form on the [Take part](/meedoen/) page. It works like this:

- Your proposal or report becomes a **public** issue in the [knowledge repository](https://github.com/straatwijsheid/knowledge), including your name if you give one. Do not put anything private in it. The form service creates the issue for you, so your IP address and email address are not in it.
- An email address is optional. If you give one, it is **not** put in the public issue, which says only "contact on file". It is stored privately in Cloudflare Workers KV for up to 90 days so I can reply, then deleted automatically.
- Cloudflare Turnstile checks that you are a person and not a bot. Cloudflare processes your IP address and browser signals for that purpose, under [its own privacy policy](https://www.cloudflare.com/privacypolicy/). The form service runs on Cloudflare Workers, so your submission passes through Cloudflare on its way to GitHub.
- To stop floods, Cloudflare briefly counts submissions per IP address (for about a minute). We do not store or log the address.
- The form suggests gemeenten and streets from small lists of names on the map site (`maps.straatwijsheid.nl`, hosted on GitHub Pages, which receives your IP address as any host does). Your browser fetches the list of gemeenten when you first click into the Gemeente box, and the list of streets for the gemeente you choose, so GitHub can see that you opened the form and, from the file name, which gemeente you chose. What you type is not sent there, and these requests carry no cookies and no referrer. If the lists cannot be fetched, the form works without suggestions.
- The form service does not log what you write.
- By contributing you agree your answer may be published under CC-BY 4.0, credited as you wish.

## Remembering your name and email

The form can fill in your name and email for you next time. This is off unless you tick **Remember my name and email on this device**.

- **What is saved:** the name and email you sent, and the date they were saved. Your proposal and your agreement to CC-BY 4.0 are not saved, so you are asked to agree each time.
- **Where:** in your browser's local storage on this device, for straatwijsheid.nl. It is not a cookie, and saving it sends nothing to me. Your name and email reach me only when you send the form, as described above.
- **When:** it is saved when a form you send is accepted.
- **How long:** for 12 months after the last time it was saved. After that it is no longer filled in, and it is deleted the next time you open the form.
- **Removing it:** untick the box or press **Forget me** to delete it at once, or clear this site's data in your browser. This does not delete anything you have already sent.

Anyone who uses the same browser can see what is saved, so do not tick the box on a shared computer.

## Your rights

You can ask to see, correct or delete your data, and to object to its use. Contact me as above and mention the issue number if there is one. I will delete a stored email address on request. A public GitHub issue can only be removed by a repository administrator, so ask and I will delete it. Copies others made or cached before then are outside my control.

If you are unhappy with how I handle your data, you can complain to the Dutch data protection authority, the [Autoriteit Persoonsgegevens](https://autoriteitpersoonsgegevens.nl).

## The data itself

The street-name dataset is built from public sources (OpenStreetMap, Wikidata, BAG and others) and describes streets, not people living on them. See [sources and licences](/docs/sources-and-licences/).

## Changes

This page lives in the [website repository](https://github.com/straatwijsheid/website), so every change is in its history.
