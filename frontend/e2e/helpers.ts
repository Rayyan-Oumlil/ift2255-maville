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

export async function report(page: Page, place: string) {
  await enterAs(page, 'résident');
  await page.goto('/residents/signaler');
  await page.getByLabel('Type de problème').selectOption({ label: 'Chaussée, nid-de-poule' });
  await page.getByLabel('Lieu du problème').fill(place);
  await page.getByLabel('Description du problème').fill('Un grand trou dans la chaussée');
  await page.getByRole('button', { name: 'Signaler le problème' }).click();
  await page.waitForURL(/signalements/);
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
