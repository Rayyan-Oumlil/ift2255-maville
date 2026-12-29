import { expect, type Page } from '@playwright/test';

export type Role = 'résident' | 'prestataire' | 'agent de la Ville';

export async function enterAs(page: Page, role: Role) {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/');
  await page.getByRole('button', { name: `Entrer comme ${role}` }).click();
  await page.waitForURL(/\/(residents|prestataires|stpm)/);
}

/** Un lieu unique, reconnaissable pour effacer ensuite les lignes de test. */
export const testPlace = () => `${Date.now()}${Math.floor(Math.random() * 1000)} Rue Test E2E, Villeray`;

export const card = (page: Page, text: string) => page.getByRole('article').filter({ hasText: text });

export async function report(page: Page, place: string, extra?: () => Promise<void>) {
  await enterAs(page, 'résident');
  await page.goto('/residents/signaler');
  await page.getByLabel('Type de problème').selectOption({ label: 'Chaussée, nid-de-poule' });
  await page.getByLabel('Lieu du problème').fill(place.replace(/, Villeray$/, ''));
  await page.getByLabel('Quartier', { exact: true }).selectOption('Villeray');
  await page.getByLabel('Description du problème').fill('Un grand trou dans la chaussée');
  await extra?.();
  await page.getByRole('button', { name: 'Signaler le problème' }).click();
  await page.waitForURL(/\/signalements\/\d+$/);
  await expect(card(page, place)).toContainText('Travaux routiers');
}

/** La liste montre 20 éléments à la fois. */
export async function reveal(page: Page, place: string) {
  await expect(page.getByRole('article').first()).toBeVisible();
  while (!(await card(page, place).count()) && (await page.getByRole('button', { name: /Afficher plus/ }).count())) {
    await page.getByRole('button', { name: /Afficher plus/ }).click();
    await expect(page.getByRole('button', { name: 'Chargement...' })).toHaveCount(0);
  }
  return card(page, place);
}

export async function apply(page: Page, place: string) {
  await enterAs(page, 'prestataire');
  const problem = await reveal(page, place);
  await problem.getByRole('button', { name: 'Postuler' }).click();
  await problem.getByLabel('Votre plan').fill('Réparation complète de la chaussée');
  await problem.getByLabel(/Coût estimé/).fill('900.50');
  await problem.getByRole('button', { name: 'Envoyer ma candidature' }).click();
  await expect(problem.getByText('Candidature envoyée')).toBeVisible();
}

export async function finishWorks(page: Page, place: string) {
  await apply(page, place);
  await enterAs(page, 'agent de la Ville');
  await card(page, place).getByRole('button', { name: 'Accepter' }).click();
  await expect(page.getByText('Candidature acceptée, projet créé')).toBeVisible();
  await enterAs(page, 'prestataire');
  await page.goto('/prestataires/projets');
  await card(page, place).getByRole('button', { name: 'Démarrer' }).click();
  await end(page, place);
}

export async function end(page: Page, place: string) {
  await card(page, place).getByRole('button', { name: 'Terminer' }).click();
  await card(page, place).getByRole('button', { name: 'Confirmer' }).click();
  await expect(card(page, place)).toContainText('Terminé le');
}

export async function openMine(page: Page, place: string) {
  await enterAs(page, 'résident');
  await card(page, place).getByRole('link', { name: place }).click();
  await page.waitForURL(/\/signalements\/\d+$/);
}
