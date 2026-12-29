import { test, expect, type Page } from '@playwright/test';

async function enterAs(page: Page, role: 'résident' | 'prestataire' | 'agent de la Ville') {
  await page.goto('/login');
  await page.getByRole('button', { name: `Entrer comme ${role}` }).click();
  await page.waitForURL(/\/(residents|prestataires|stpm)/);
}

test('a signed-out visitor sees what the product is', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/login/);
  await expect(page.getByText("Ce n'est pas un service de la Ville de Montréal")).toBeVisible();
});

test('a resident report is followed through application and approval', async ({ page }) => {
  const place = `${Date.now()} Rue Test, Villeray`;

  await enterAs(page, 'résident');
  await page.goto('/residents/signaler');
  await page.getByLabel(/Lieu du problème/).fill(place);
  await page.getByLabel(/Description du problème/).fill('Un grand trou dans la chaussée');
  await page.getByRole('button', { name: 'Signaler le problème' }).click();
  await page.waitForURL(/signalements/);
  await expect(page.getByRole('article').filter({ hasText: place })).toBeVisible();

  await page.evaluate(() => localStorage.clear());
  await enterAs(page, 'prestataire');
  const problem = page.getByRole('article').filter({ hasText: place });
  await problem.getByRole('button', { name: 'Postuler' }).click();
  await problem.getByLabel('Votre plan').fill('Réparation complète de la chaussée');
  await problem.getByLabel(/Coût estimé/).fill('900');
  await problem.getByRole('button', { name: 'Envoyer ma candidature' }).click();
  await expect(page.getByText('Candidature envoyée')).toBeVisible();

  await page.evaluate(() => localStorage.clear());
  await enterAs(page, 'agent de la Ville');
  await page.getByText(place).locator('xpath=ancestor::div[.//button][1]').getByRole('button', { name: 'Accepter' }).click();
  await expect(page.getByText('Candidature traitée avec succès')).toBeVisible();

  await page.evaluate(() => localStorage.clear());
  await enterAs(page, 'résident');
  await expect(page.getByRole('article').filter({ hasText: place }).getByRole('list')).toHaveAttribute('aria-label', /Travaux approuvés/);
});

test('a resident cannot open the city staff pages', async ({ page }) => {
  await enterAs(page, 'résident');
  await page.goto('/stpm/candidatures');
  await expect(page).toHaveURL(/residents\/signalements/);
});
