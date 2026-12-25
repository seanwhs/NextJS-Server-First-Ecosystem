# Preface — How to Use This Book

This book teaches **Next.js 16 server-first architecture** the way working engineers actually learn: one real application, built end to end, with every concept introduced at the moment it becomes necessary. The application is **DevFlow Events** — a developer-events platform for Singapore's tech community with a public catalog, event detail pages, registration, and an organizer console. Every code sample in the book is drawn from that codebase, and the complete application ships in this repository under `app/`.

## Who this book is for

You are a working adult developer, a career-switcher moving into full-stack work, or a team lead evaluating the App Router for production. You know JavaScript and React fundamentals (components, props, `useState`, basic hooks) and have built at least one web application end to end. You do **not** need prior Next.js experience: Chapter 2 starts from the machinery, and every framework term is defined on first use.

## The Four-Question Framework

Every major concept in this book is examined through four questions: **What** is it, **Why** does it matter, **When** do you use it (and when not), and **How** does it work in practice. The questions are stated explicitly in Chapter 1 and applied consistently thereafter — they are also the structure of the self-check questions in the Companion Workbook and the problem bank on the learning portal.

## Reading modes

The book supports three levels of depth, marked inline. The base text is the **Applied** track: what to do and why, with working code. Shaded **Analytical** passages add the mechanics — why the machinery behaves as it does. **Deep-Dive** passages go furthest: implementation reasoning, edge cases, and the implications for teams. Read straight through on the Applied track and return to the deeper layers when a decision lands on your desk. The learning portal's reader implements the same three modes as a toggle, filtering the identical source text.

## The pitfall traps

Six **Pitfall Trap Labs** (PT-0 through PT-6) run through the chapters — the Data Waterfall, the Eager `'use client'`, the Invisible Mutation, the Streaming Skeleton Swap, Hidden-≠-Authorized, and the Unvalidated Action. Each is named, reproducible, and paired with a corrective derivation and a self-check. The Companion Workbook turns each into a graded, hands-on lab with an answer key; the portal's problem bank turns each into scored self-check questions.

## What you will build

By the final chapter you will have: a Zod-validated domain layer with swappable repositories; a route tree with structural loading, error, and not-found states; Server Actions with progressive-enhancement forms; a Cache Components strategy (`use cache`, `cacheLife`, `cacheTag`, `updateTag`, `revalidateTag`, `refresh`) that a reviewer can defend; streamed shells with honest skeletons under Partial Prerendering; a `proxy.ts` network boundary with action-level authorization; and a Vitest suite with a CI-enforced client budget. The tutorial series in `tutorials/` rebuilds it step by step if you prefer to drive.

## Conventions

Code is TypeScript 5.x on Node.js 22 LTS, Next.js 16, React 19, Tailwind CSS v4, and Zod — all FOSS. Command-line examples assume a POSIX shell. Figures marked *illustrative* model the concepts qualitatively; they are not benchmarks. All sample data (events, venues, registration counts) is synthetic sample data for a fictional community platform — no real agency or vendor data is used or implied.

**Sean Wong** — Singapore
