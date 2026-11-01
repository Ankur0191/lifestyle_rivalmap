/**
 * STAGE 1 — Ephemeral session state only.
 *
 * This module holds competitor data in a process-scoped array. All changes
 * (add, edit, remove) survive client-side navigation but reset on hard reload.
 *
 * This is intentional: the real persistence target is Supabase (Stage 3).
 * Do NOT add localStorage, sessionStorage, or any other local persistence here.
 *
 * STAGE 3 migration: replace each method body with the Supabase equivalent.
 * The exported interface (getAll, getBySlug, create, update, remove) is the
 * stable contract that all calling components depend on — it must not change.
 *
 * Supabase equivalents (for reference):
 *   getAll()           → supabase.from('competitors').select('*').eq('organization_id', orgId)
 *   getBySlug(slug)    → supabase.from('competitors').select('*').eq('slug', slug).single()
 *   create(input)      → supabase.from('competitors').insert(normalized).select().single()
 *   update(id, patch)  → supabase.from('competitors').update(normalized).eq('id', id)
 *   remove(id)         → supabase.from('competitors').delete().eq('id', id)
 */

import { SEED_COMPETITORS } from "@/data/seedCompetitors";
import type { Competitor, CreateCompetitorInput, UpdateCompetitorInput } from "./types";
import { generateId, generateSlug, uniqueSlug } from "./helpers";

// Module-level session state — intentionally ephemeral
let _store: Competitor[] = [...SEED_COMPETITORS];

function getSlugs(excludeId?: string): Set<string> {
  return new Set(_store.filter(c => c.id !== excludeId).map(c => c.slug));
}

const competitorRepository = {
  /** Return a shallow copy of all competitors. */
  getAll(): Competitor[] {
    return [..._store];
  },

  /** Find by primary key. */
  getById(id: string): Competitor | undefined {
    return _store.find(c => c.id === id);
  },

  /** Find by URL slug. */
  getBySlug(slug: string): Competitor | undefined {
    return _store.find(c => c.slug === slug);
  },

  /**
   * Create a new competitor from form input.
   * Generates id, slug, timestamps, and defaults automatically.
   */
  create(input: CreateCompetitorInput): Competitor {
    const id = generateId();
    const baseSlug = generateSlug(input.name);
    const slug = uniqueSlug(baseSlug, getSlugs());
    const now = new Date().toISOString();

    const competitor: Competitor = {
      id,
      name: input.name,
      slug,
      domain: input.domain,
      description: input.description ?? "",
      website: input.website,
      revenue: input.revenue,
      revenueRaw: input.revenueRaw,
      employees: input.employees,
      employeesRaw: input.employeesRaw,
      growth: input.growth,
      growthRaw: input.growthRaw,
      coreBusiness: input.coreBusiness ?? [],
      keyMarkets: input.keyMarkets ?? [],
      scrapingUrls: input.scrapingUrls ?? {},
      isTracked: true,
      isPrimary: false,
      status: "recently-added",
      addedAt: now.split("T")[0],
      createdAt: now,
      updatedAt: now,
    };

    _store = [..._store, competitor];
    return competitor;
  },

  /**
   * Apply a partial update to an existing competitor.
   * Regenerates the slug if the name changes (uniqueness-checked).
   * Always updates `updatedAt`.
   */
  update(id: string, patch: UpdateCompetitorInput): Competitor {
    const existing = _store.find(c => c.id === id);
    if (!existing) throw new Error(`Competitor not found: ${id}`);

    let slug = existing.slug;
    if (patch.name && patch.name !== existing.name) {
      const baseSlug = generateSlug(patch.name);
      slug = uniqueSlug(baseSlug, getSlugs(id));
    }

    const updated: Competitor = {
      ...existing,
      ...patch,
      id,
      slug,
      updatedAt: new Date().toISOString(),
    };

    _store = _store.map(c => (c.id === id ? updated : c));
    return updated;
  },

  /**
   * Remove a competitor from the session store.
   * This is soft-removal from the tracked set; the record is gone from state.
   */
  remove(id: string): void {
    _store = _store.filter(c => c.id !== id);
  },

  /**
   * Toggle the `isTracked` flag on a competitor.
   * Convenience wrapper around `update`.
   */
  setTracked(id: string, isTracked: boolean): Competitor {
    return competitorRepository.update(id, { isTracked } as UpdateCompetitorInput);
  },

  /**
   * Reset the session store back to seed data.
   * Useful for testing; not exposed in production UI.
   */
  reset(): void {
    _store = [...SEED_COMPETITORS];
  },
};

export { competitorRepository };
export default competitorRepository;
