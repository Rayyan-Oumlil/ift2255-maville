import { test, expect } from '@playwright/test';
import { enterAs, type Role } from './helpers';

const PAGES: Record<Role, string[]> = {
  'résident': ['/residents/signalements', '/residents/signaler', '/residents', '/signalements/1', '/notifications'],
  'prestataire': ['/prestataires', '/prestataires/candidatures', '/prestataires/projets', '/notifications'],
  'agent de la Ville': ['/stpm/candidatures', '/stpm', '/stpm/tableau', '/signalements/1', '/notifications'],
};

for (const [role, pages] of Object.entries(PAGES) as [Role, string[]][]) {
  test(`every page loads for: ${role}`, async ({ page }) => {
    const problems: string[] = [];
    page.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(m.text()));
    page.on('pageerror', (e) => problems.push(e.message));
    await enterAs(page, role);
    for (const path of pages) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.getByRole('status', { name: 'Chargement' })).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${path} is too wide`).toBeLessThanOrEqual(0);
    }
    expect(problems).toEqual([]);
  });
}

test('a visitor sees what the product is, and private pages lead there', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText("Ce n'est pas un service de la Ville de Montréal")).toBeVisible();
  await page.goto('/stpm');
  await expect(page).toHaveURL(/login/);
});

test('each role stays on its own pages, and an unknown address says so', async ({ page }) => {
  await enterAs(page, 'résident');
  await page.goto('/stpm/candidatures');
  await expect(page).toHaveURL(/residents\/signalements/);
  await page.goto('/nexiste-pas');
  await expect(page.getByRole('heading', { name: 'Page introuvable' })).toBeVisible();
});

test('the account menu switches role and signs out', async ({ page, isMobile }) => {
  await enterAs(page, 'résident');
  const openMenu = async () => {
    if (isMobile) await page.getByRole('button', { name: 'Ouvrir le menu' }).click();
    await page.getByRole('button', { name: /^Compte/ }).click();
  };
  await openMenu();
  await page.getByRole('button', { name: 'Continuer comme prestataire' }).click();
  await page.waitForURL(/\/prestataires$/);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await openMenu();
  await page.getByRole('button', { name: 'Déconnexion' }).click();
  await page.waitForURL(/login/);
  await page.goto('/prestataires');
  await expect(page).toHaveURL(/login/);
});

test('the report form explains what is missing and sends nothing', async ({ page }) => {
  await enterAs(page, 'résident');
  await page.goto('/residents/signaler');
  await page.getByLabel('Lieu du problème').fill('   ');
  await page.getByLabel('Description du problème').fill('court');
  await page.getByRole('button', { name: 'Signaler le problème' }).click();
  await expect(page.getByText('Choisissez un type de problème.')).toBeVisible();
  await expect(page.getByText("Indiquez l'adresse ou l'intersection.")).toBeVisible();
  await expect(page.getByText('Choisissez un quartier.')).toBeVisible();
  await expect(page.getByText(/10 caractères ou plus/)).toBeVisible();
  await expect(page).toHaveURL(/signaler$/);
});

test('roadworks can be searched and listed further', async ({ page }) => {
  await enterAs(page, 'résident');
  await page.goto('/residents');
  await page.getByRole('button', { name: 'liste' }).click();
  await expect(page.getByRole('article')).toHaveCount(20);
  await page.getByRole('button', { name: /Afficher plus/ }).click();
  await expect(page.getByRole('article')).toHaveCount(40);
  await page.getByLabel(/Chercher une rue/).fill('zzzz introuvable');
  await expect(page.getByText('Aucun chantier ne correspond')).toBeVisible();
});

test('a server that does not answer is said plainly, and trying again works', async ({ page }) => {
  await page.goto('/');
  await page.route('**/api/auth/login', (route) => route.abort());
  await page.getByRole('button', { name: 'Entrer comme résident' }).click();
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Impossible de joindre le serveur');
  await page.unroute('**/api/auth/login');
  await page.getByRole('button', { name: 'Entrer comme résident' }).click();
  await page.waitForURL(/signalements/);

  await page.route('**/problemes', (route) => route.abort());
  await page.reload();
  await expect(page.getByText('Impossible de joindre le serveur')).toBeVisible();
  await page.unroute('**/problemes');
  await page.getByRole('button', { name: 'Réessayer' }).click();
  await expect(page.getByRole('article').first()).toBeVisible();
});

test('signing in with a password, local server only', async ({ page, baseURL }) => {
  test.skip(!baseURL!.includes('localhost'), 'no passwords typed on the public site');
  await page.goto('/login');
  await page.getByLabel(/Courriel/).fill('marie@test.com');
  await page.getByLabel('Mot de passe').fill('mauvais');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page.getByRole('main').getByRole('alert')).toBeVisible();
  await page.getByLabel(/Courriel/).fill('  MARIE@test.com ');
  await page.getByLabel('Mot de passe').fill('password123');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await page.waitForURL(/signalements/);
});
