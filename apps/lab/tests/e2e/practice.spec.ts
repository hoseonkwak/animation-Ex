import { expect, test } from '@playwright/test'
import catalog from '../../server/internalPreviewCatalog.json' with { type: 'json' }

test('Practice 홈에서 준비된 Kit 10개를 보고 바로 연습한다', async ({ page }, testInfo) => {
  await page.goto('/practice')
  await expect(page.getByRole('heading', { name: '시작 코드가 있는 예제' })).toBeVisible()
  await expect(page.locator('.practice-kit-grid .example-card')).toHaveCount(10)
  if (process.env.KWAK_CAPTURE_KITS === '1') {
    await page.screenshot({
      path: testInfo.outputPath('practice-home-desktop.png'),
      fullPage: true,
    })
  }
  await page.setViewportSize({ width: 390, height: 844 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  if (process.env.KWAK_CAPTURE_KITS === '1') {
    await page.screenshot({ path: testInfo.outputPath('practice-home-mobile.png'), fullPage: true })
  }
  const card = page.locator('[data-example-id="entry-basic-1"]')
  await expect(card.getByRole('button', { name: /미리보기/ })).toBeVisible()
  const thumbnail = card.locator('.preview-thumbnail img')
  await expect(thumbnail).toHaveAttribute(
    'src',
    `/self-hosted-thumbnails/gsap-basic-tween-${catalog['gsap-basic-tween'].version}.png`,
  )
  await expect
    .poll(() => thumbnail.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0)
  await card.getByRole('button', { name: /미리보기/ }).click()
  await expect(page.getByRole('dialog', { name: /미리보기/ })).toBeVisible()
  await page.getByRole('button', { name: '미리보기 닫기' }).click()
  await expect(page.getByRole('dialog', { name: /미리보기/ })).toBeHidden()
  await card.getByRole('link', { name: '시작 코드로 연습하기' }).click()
  await expect(page).toHaveURL(/\/practice\/drafts\/[a-f0-9-]+$/)
  await expect(page.getByRole('textbox', { name: 'JavaScript 코드' })).toHaveCount(0)
  await page.getByRole('tab', { name: 'JS' }).click()
  await expect(page.getByRole('textbox', { name: 'JavaScript 코드' })).toHaveText(/gsap\.to/)
})

test('준비된 Kit에서 자체 시작 코드를 불러오고 초기화해도 같은 버전을 유지한다', async ({
  page,
}) => {
  await page.goto('/examples/interactive-card-hover')
  await page.getByRole('link', { name: '연습하기', exact: true }).click()
  await expect(page).toHaveURL(/\/practice\/drafts\/[a-f0-9-]+$/)
  const preview = page.frameLocator('iframe[title="내 코드 실행 화면"]')
  const card = preview.getByRole('button', { name: /움직이는 카드/ })
  await expect(card).toBeVisible()
  await card.hover({ position: { x: 30, y: 30 } })
  await expect
    .poll(() => card.evaluate((element) => (element as HTMLElement).style.getPropertyValue('--ry')))
    .not.toBe('0.0deg')
  await page.getByText('연습 환경', { exact: true }).click()
  await expect(page.locator('.practice-kit-info')).toContainText('practice-card-hover-v1')
  await page.getByRole('textbox', { name: 'HTML 코드' }).fill('<main>직접 수정</main>')
  await page.getByRole('button', { name: 'Run', exact: true }).click()
  await expect(preview.locator('main')).toHaveText('직접 수정')
  page.once('dialog', (dialog) => void dialog.accept())
  await page.getByRole('button', { name: '초기화' }).click()
  await expect(preview.getByRole('button', { name: /움직이는 카드/ })).toBeVisible()
  await page.reload()
  await expect(preview.getByRole('button', { name: /움직이는 카드/ })).toBeVisible()
})

test('GSAP Kit이 격리 실행 화면에서 움직이고 CodePen에도 같은 버전을 전달한다', async ({
  page,
}) => {
  await page.goto('/examples/gsap-basic-tween')
  await page.getByRole('link', { name: '연습하기', exact: true }).click()
  await expect(page).toHaveURL(/\/practice\/drafts\/[a-f0-9-]+$/)
  const preview = page.frameLocator('iframe[title="내 코드 실행 화면"]')
  const box = preview.getByLabel('움직이는 상자')
  await expect(box).toBeVisible()
  await expect
    .poll(() => box.evaluate((element) => (element as HTMLElement).style.transform))
    .toContain('translate')
  const exportData = JSON.parse(
    await page
      .locator('form[action="https://codepen.io/cpe/pen/define/"] input[name="data"]')
      .inputValue(),
  ) as { js_external: string }
  expect(exportData.js_external).toBe('https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js')
  await page.reload()
  await expect(preview.getByLabel('움직이는 상자')).toBeVisible()
  await page.getByText('연습 환경', { exact: true }).click()
  await expect(page.locator('.practice-kit-info')).toContainText('GSAP 3.15.0')
})

test('GSAP Kit은 움직임 줄이기 설정에서 최종 상태를 표시한다', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/examples/gsap-basic-tween')
  await page.getByRole('link', { name: '연습하기', exact: true }).click()
  const box = page.frameLocator('iframe[title="내 코드 실행 화면"]').getByLabel('움직이는 상자')
  await expect(box).toBeVisible()
  await expect
    .poll(() => box.evaluate((element) => (element as HTMLElement).style.transform))
    .toContain('180px')
})

test('크기·위치 Kit을 실행하고 다시 재생할 수 있다', async ({ page }) => {
  await page.goto('/examples/gsap-basic-transform')
  await page.getByRole('link', { name: '연습하기', exact: true }).click()
  const preview = page.frameLocator('iframe[title="내 코드 실행 화면"]')
  const shape = preview.getByLabel('크기와 위치가 바뀌는 원')
  await expect(shape).toBeVisible()
  await expect
    .poll(() => shape.evaluate((element) => (element as HTMLElement).style.transform))
    .toContain('scale(1.45')
  await preview.getByRole('button', { name: '다시 실행' }).click()
  await expect
    .poll(() => shape.evaluate((element) => (element as HTMLElement).style.transform))
    .not.toContain('scale(1.45')
  await expect
    .poll(() => shape.evaluate((element) => (element as HTMLElement).style.transform))
    .toContain('scale(1.45')
  await page.reload()
  await expect(shape).toBeVisible()
})

test('from·fromTo·timeline Kit이 실제 코드로 순서대로 등장한다', async ({ page }) => {
  await page.goto('/examples/gsap-from-fromto-timeline')
  await page.getByRole('link', { name: '연습하기', exact: true }).click()
  const preview = page.frameLocator('iframe[title="내 코드 실행 화면"]')
  await expect(preview.getByText('fromTo')).toBeVisible()
  await expect(preview.getByText('timeline', { exact: true })).toBeVisible()
  await preview.getByRole('button', { name: '순서 다시 보기' }).click()
  await expect(preview.locator('.timeline-step')).toHaveCount(3)
  expect(
    await preview
      .locator('.timeline-step')
      .first()
      .evaluate((element) => {
        const gsap = (
          window as unknown as { gsap: { getTweensOf: (target: Element) => unknown[] } }
        ).gsap
        return gsap.getTweensOf(element).length
      }),
  ).toBeGreaterThan(0)
  await expect(page.getByText('정상 실행')).toBeVisible()
  const data = JSON.parse(
    await page
      .locator('form[action="https://codepen.io/cpe/pen/define/"] input[name="data"]')
      .inputValue(),
  ) as { js: string; js_external: string }
  expect(data.js).toContain('gsap.timeline')
  expect(data.js_external).toContain('gsap@3.15.0')
})

test('새 GSAP Kit들은 움직임 줄이기 설정에서 바로 최종 상태를 표시한다', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/examples/gsap-basic-transform')
  await page.getByRole('link', { name: '연습하기', exact: true }).click()
  const preview = page.frameLocator('iframe[title="내 코드 실행 화면"]')
  const shape = preview.getByLabel('크기와 위치가 바뀌는 원')
  await expect(shape).toBeVisible()
  expect(await shape.evaluate((element) => (element as HTMLElement).style.transform)).toContain(
    'scale(1.45',
  )

  await page.goto('/examples/gsap-from-fromto-timeline')
  await page.getByRole('link', { name: '연습하기', exact: true }).click()
  const steps = page.frameLocator('iframe[title="내 코드 실행 화면"]').locator('.timeline-step')
  await expect(steps).toHaveCount(3)
  for (const step of await steps.all()) {
    expect(await step.evaluate((element) => getComputedStyle(element).opacity)).toBe('1')
  }
})

test('포인터 Kit의 원이 입력을 따라가고 버튼으로 중앙에 돌아온다', async ({ page }) => {
  await page.goto('/examples/gsap-mouse-interaction')
  await page.getByRole('link', { name: '연습하기', exact: true }).click()
  const preview = page.frameLocator('iframe[title="내 코드 실행 화면"]')
  const field = preview.locator('.pointer-field')
  const orb = preview.getByLabel('포인터를 따라 움직이는 원')
  await expect(orb).toBeVisible()
  const start = await orb.evaluate((element) => element.getBoundingClientRect().left)
  await field.hover({ position: { x: 310, y: 100 } })
  await expect
    .poll(() => orb.evaluate((element) => element.getBoundingClientRect().left))
    .toBeGreaterThan(start + 30)
  await preview.getByRole('button', { name: '중앙으로' }).click()
  await expect
    .poll(() => orb.evaluate((element) => element.getBoundingClientRect().left))
    .toBeLessThan(start + 5)
})

test('동적 타임라인 Kit의 세 막대가 순서대로 채워진다', async ({ page }) => {
  await page.goto('/examples/gsap-dynamic-timeline')
  await page.getByRole('link', { name: '연습하기', exact: true }).click()
  const preview = page.frameLocator('iframe[title="내 코드 실행 화면"]')
  const bars = preview.locator('.rhythm-bar')
  await expect(bars).toHaveCount(3)
  await expect
    .poll(() => bars.nth(2).evaluate((element) => getComputedStyle(element).transform))
    .not.toContain('matrix(0,')
  await preview.getByRole('button', { name: '다시 재생' }).click()
  await expect(page.getByText('정상 실행')).toBeVisible()
})

test('텍스트 리빌 Kit의 단어가 나타나고 재생 버튼이 동작한다', async ({ page }) => {
  await page.goto('/examples/gsap-text-reveal')
  await page.getByRole('link', { name: '연습하기', exact: true }).click()
  const preview = page.frameLocator('iframe[title="내 코드 실행 화면"]')
  const words = preview.locator('.reveal-stage h1 span')
  await expect(words).toHaveCount(4)
  await expect
    .poll(() => words.last().evaluate((element) => getComputedStyle(element).opacity))
    .toBe('1')
  await preview.getByRole('button', { name: '다시 보기' }).click()
  await expect
    .poll(() => words.first().evaluate((element) => getComputedStyle(element).opacity))
    .toBe('1')
})

test('컬러 Kit의 배경이 변하고 멈추기 버튼에서 고정된다', async ({ page }) => {
  await page.goto('/examples/gsap-rainbow-background')
  await page.getByRole('link', { name: '연습하기', exact: true }).click()
  const preview = page.frameLocator('iframe[title="내 코드 실행 화면"]')
  const panel = preview.getByLabel('색상이 바뀌는 배경')
  await expect(panel).toBeVisible()
  const initial = await panel.evaluate((element) => getComputedStyle(element).backgroundColor)
  await expect
    .poll(() => panel.evaluate((element) => getComputedStyle(element).backgroundColor))
    .not.toBe(initial)
  await preview.getByRole('button', { name: '색상 멈추기' }).click()
  await expect(preview.getByRole('button', { name: '색상 이어보기' })).toBeVisible()
  await page.waitForTimeout(100)
  const paused = await panel.evaluate((element) => getComputedStyle(element).backgroundColor)
  await page.waitForTimeout(350)
  expect(await panel.evaluate((element) => getComputedStyle(element).backgroundColor)).toBe(paused)
})

test('SVG 선 그리기 Kit은 경로를 실제로 그린 뒤 텍스트를 표시한다', async ({ page }) => {
  await page.goto('/examples/gsap-text-drawing')
  await page.getByRole('link', { name: '연습하기', exact: true }).click()
  const preview = page.frameLocator('iframe[title="내 코드 실행 화면"]')
  const line = preview.locator('.draw-line')
  await expect(line).toBeVisible()
  await expect
    .poll(() => line.evaluate((element) => parseFloat(getComputedStyle(element).strokeDashoffset)))
    .toBe(0)
  await expect(preview.getByRole('heading', { name: '선을 따라, 생각을 잇다' })).toBeVisible()
  await preview.getByRole('button', { name: '다시 그리기' }).click()
  await expect
    .poll(() => line.evaluate((element) => parseFloat(getComputedStyle(element).strokeDashoffset)))
    .toBe(0)
})

test('ScrollTrigger Kit은 실행 화면 내부 스크롤 때 카드를 드러낸다', async ({ page }) => {
  await page.goto('/examples/gsap-scrolltrigger')
  await page.getByRole('link', { name: '연습하기', exact: true }).click()
  const preview = page.frameLocator('iframe[title="내 코드 실행 화면"]')
  const card = preview.locator('.scroll-card')
  await expect(card).toHaveCSS('visibility', 'hidden')
  await preview.locator('body').evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await expect(card).toBeVisible()
  const data = JSON.parse(
    await page
      .locator('form[action="https://codepen.io/cpe/pen/define/"] input[name="data"]')
      .inputValue(),
  ) as { js_external: string }
  expect(data.js_external).toContain(
    ';https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/ScrollTrigger.min.js',
  )
})

test('추가 Kit은 움직임 줄이기 설정에서 핵심 콘텐츠를 바로 표시한다', async ({ page }) => {
  test.setTimeout(60_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [slug, selector] of [
    ['gsap-mouse-interaction', '.pointer-orb'],
    ['gsap-dynamic-timeline', '.rhythm-bar'],
    ['gsap-text-reveal', '.reveal-stage h1'],
    ['gsap-rainbow-background', '.color-panel'],
    ['gsap-text-drawing', '.draw-title'],
    ['gsap-scrolltrigger', '.scroll-card'],
  ]) {
    await page.goto(`/examples/${slug}`)
    await page.getByRole('link', { name: '연습하기', exact: true }).click()
    const preview = page.frameLocator('iframe[title="내 코드 실행 화면"]')
    await expect(preview.locator(selector).first(), slug).toBeVisible()
    await expect(page.getByText('정상 실행')).toBeVisible()
  }
  await expect(
    page.frameLocator('iframe[title="내 코드 실행 화면"]').locator('.scroll-card'),
  ).toHaveCSS('visibility', 'visible')
})

test('10개 Kit의 데스크톱·모바일 실행 화면에 가로 잘림이 없다', async ({ page }, testInfo) => {
  test.setTimeout(120_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const slugs = [
    'interactive-card-hover',
    'gsap-basic-tween',
    'gsap-basic-transform',
    'gsap-from-fromto-timeline',
    'gsap-mouse-interaction',
    'gsap-dynamic-timeline',
    'gsap-text-reveal',
    'gsap-rainbow-background',
    'gsap-text-drawing',
    'gsap-scrolltrigger',
  ]
  for (const viewport of [
    { width: 1280, height: 800 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport)
    for (const slug of slugs) {
      await page.goto(`/examples/${slug}`)
      await page.getByRole('link', { name: '연습하기', exact: true }).click()
      if (viewport.width < 1024) {
        await page.getByRole('link', { name: '이어서 연습' }).click()
        await page.getByRole('tab', { name: '실행 화면' }).click()
      }
      const preview = page.frameLocator('iframe[title="내 코드 실행 화면"]')
      await expect(preview.locator('main'), slug).toBeVisible()
      const width = await preview.locator('body').evaluate(() => ({
        document: document.documentElement.scrollWidth,
        viewport: window.innerWidth,
      }))
      expect(width.document, `${slug} @ ${viewport.width}px`).toBeLessThanOrEqual(
        width.viewport + 1,
      )
      if (process.env.KWAK_CAPTURE_KITS === '1') {
        await page
          .locator('iframe[title="내 코드 실행 화면"]')
          .screenshot({ path: testInfo.outputPath(`${slug}-${viewport.width}.png`) })
      }
    }
  }
})

test('Dark 테마와 움직임 줄이기 설정을 작업 공간과 Kit에 적용한다', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => localStorage.setItem('kwak-motion:theme', 'dark'))
  await page.goto('/examples/interactive-card-hover')
  await page.getByRole('link', { name: '연습하기', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  const card = page
    .frameLocator('iframe[title="내 코드 실행 화면"]')
    .getByRole('button', { name: /움직이는 카드/ })
  await expect(card).toBeVisible()
  expect(await card.evaluate((element) => getComputedStyle(element).transitionDuration)).toBe('0s')
})

test('Kit을 불러오지 못하면 오류를 알리고 같은 예제를 빈 코드로 연습할 수 있다', async ({
  page,
}) => {
  await page.route('**/api/v1/examples/interactive-card-hover/practice-kit', (route) =>
    route.fulfill({ status: 503, body: '{}' }),
  )
  await page.goto('/examples/interactive-card-hover')
  await page.getByRole('link', { name: '연습하기', exact: true }).click()
  await expect(page.getByText('시작 코드를 불러오지 못했습니다.')).toBeVisible()
  await page.getByRole('button', { name: '빈 코드로 시작' }).click()
  await expect(page).toHaveURL(/\/practice\/drafts\/[a-f0-9-]+$/)
  await expect(page.frameLocator('iframe[title="내 코드 실행 화면"]').locator('.stage')).toHaveText(
    '여기에서 시작해보세요',
  )
})

test('예제에서 빈 코드 연습을 시작하고 저장된 코드가 실행·복원된다', async ({ page }) => {
  await page.goto('/examples/gsap-scrollsmoother')
  await page.getByRole('link', { name: '연습하기', exact: true }).click()

  await expect(page).toHaveURL(/\/practice\/drafts\/[a-f0-9-]+$/)
  const preview = page.frameLocator('iframe[title="내 코드 실행 화면"]')
  await expect(preview.locator('.stage')).toHaveText('여기에서 시작해보세요')

  await page
    .getByRole('textbox', { name: 'HTML 코드' })
    .fill('<main id="result">직접 만든 화면</main>')
  await page.getByRole('button', { name: 'Run', exact: true }).click()
  await expect(preview.locator('#result')).toHaveText('직접 만든 화면')
  await expect(page.getByText('저장됨', { exact: true })).toBeVisible()
  const exportForm = page.locator('form[action="https://codepen.io/cpe/pen/define/"]')
  await expect(exportForm).toHaveAttribute('method', 'post')
  const exportData = JSON.parse(await exportForm.locator('input[name="data"]').inputValue()) as {
    html: string
  }
  expect(exportData.html).toBe('<main id="result">직접 만든 화면</main>')
  await page.getByRole('button', { name: '코드 복사' }).click()
  await expect(page.locator('#practice-copy-html')).toHaveValue(
    '<main id="result">직접 만든 화면</main>',
  )
  await page.getByRole('button', { name: '닫기' }).click()

  await page.reload()
  await expect(page.getByRole('textbox', { name: 'HTML 코드' })).toHaveText(
    '<main id="result">직접 만든 화면</main>',
  )
  await expect(preview.locator('#result')).toHaveText('직접 만든 화면')
})

test('같은 예제에 다시 들어오면 기존 초안 보존과 새 초안 생성을 선택한다', async ({ page }) => {
  await page.goto('/examples/gsap-basic-transform')
  await page.getByRole('link', { name: '연습하기', exact: true }).click()
  await expect(page).toHaveURL(/\/practice\/drafts\/[a-f0-9-]+$/)
  const firstUrl = page.url()
  await page.getByRole('textbox', { name: 'HTML 코드' }).fill('<main>내가 수정한 버전</main>')
  await page.getByRole('button', { name: 'Run', exact: true }).click()
  await page.route('**/api/v1/examples/gsap-basic-transform/practice-kit', async (route) => {
    const response = await route.fetch()
    const body = (await response.json()) as {
      data: { versionId: string; code: { html: string } }
    }
    body.data.versionId = 'practice-basic-transform-v3'
    body.data.code.html = body.data.code.html.replace('</main>', '<p>새 버전</p></main>')
    await route.fulfill({ response, json: body })
  })
  await page.goto('/examples/gsap-basic-transform')
  await page.getByRole('link', { name: '연습하기', exact: true }).click()
  await expect(page.getByRole('heading', { name: '이 예제를 연습한 기록이 있어요.' })).toBeVisible()
  await page.getByRole('link', { name: '이어서 연습' }).click()
  await expect(page).toHaveURL(firstUrl)
  await expect(page.getByRole('textbox', { name: 'HTML 코드' })).toHaveText(
    '<main>내가 수정한 버전</main>',
  )
  await page.getByText('연습 환경', { exact: true }).click()
  await expect(page.locator('.practice-kit-info')).toContainText('practice-basic-transform-v2')
  await page.goto('/examples/gsap-basic-transform')
  await page.getByRole('link', { name: '연습하기', exact: true }).click()
  await page.getByRole('button', { name: '새로 시작' }).click()
  await expect(page).toHaveURL(/\/practice\/drafts\/[a-f0-9-]+$/)
  expect(page.url()).not.toBe(firstUrl)
  await expect(page.getByRole('textbox', { name: 'HTML 코드' })).toHaveText(/새 버전/)
  await page.getByText('연습 환경', { exact: true }).click()
  await expect(page.locator('.practice-kit-info')).toContainText('practice-basic-transform-v3')
  await page.goto(firstUrl)
  await expect(page.getByRole('textbox', { name: 'HTML 코드' })).toHaveText(
    '<main>내가 수정한 버전</main>',
  )
})

test('빈 연습에 GSAP 플러그인을 자동 연결하고 환경 선택과 내보내기를 유지한다', async ({
  page,
}) => {
  await page.goto('/practice/new?reference=gsap-scrollsmoother')
  const library = page.getByRole('combobox', { name: '라이브러리' })
  await expect(library).toHaveValue('smoother')
  await page
    .getByRole('textbox', { name: 'HTML 코드' })
    .fill(
      '<div id="smooth-wrapper"><div id="smooth-content"><main style="height:1400px">GSAP 연습</main></div></div>',
    )
  await page.getByRole('tab', { name: 'JS', exact: true }).click()
  await page
    .getByRole('textbox', { name: 'JavaScript 코드' })
    .fill(
      "gsap.registerPlugin(ScrollTrigger, ScrollSmoother); ScrollSmoother.create({smooth:1}); gsap.set('main', {x:12}); document.querySelector('main').dataset.smoother = String(!!ScrollSmoother.get());",
    )
  await page.getByRole('button', { name: 'Run', exact: true }).click()
  const main = page.frameLocator('iframe[title="내 코드 실행 화면"]').locator('main')
  await expect(main).toHaveAttribute('data-smoother', 'true')
  await expect(main).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 12, 0)')
  const payload = JSON.parse(await page.locator('form input[name="data"]').inputValue()) as {
    js_external: string
  }
  expect(payload.js_external.split(';')).toEqual([
    'https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js',
    'https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/ScrollTrigger.min.js',
    'https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/ScrollSmoother.min.js',
  ])
  await page.evaluate(async () => {
    await new Promise<void>((resolve, reject) => {
      const opened = indexedDB.open('kwak-motion-practice', 1)
      opened.onerror = () => reject(opened.error)
      opened.onsuccess = () => {
        const db = opened.result
        const transaction = db.transaction('drafts', 'readwrite')
        const store = transaction.objectStore('drafts')
        const request = store.get(location.pathname.split('/').at(-1)!)
        request.onsuccess = () => {
          const oldDraft = request.result
          oldDraft.libraries = []
          delete oldDraft.librariesConfigured
          store.put(oldDraft)
        }
        transaction.oncomplete = () => {
          db.close()
          resolve()
        }
        transaction.onerror = () => reject(transaction.error)
      }
    })
  })
  await page.reload()
  await expect(library).toHaveValue('smoother')
  await expect(main).toHaveAttribute('data-smoother', 'true')
  await library.selectOption('none')
  await expect(page.getByText('저장됨', { exact: true })).toBeVisible()
  await page.reload()
  await expect(library).toHaveValue('none')
  await page.getByRole('tab', { name: 'JS', exact: true }).click()
  await expect(page.getByRole('textbox', { name: 'JavaScript 코드' })).toHaveText(
    /ScrollSmoother.create/,
  )
})

test('주소와 도메인을 확인해 추가한 JS·CSS·이미지만 로드하고 초안에 보관한다', async ({ page }) => {
  const origin = 'https://practice-assets.example.test'
  const requests: string[] = []
  await page.route(origin + '/**', async (route) => {
    const url = route.request().url()
    requests.push(url)
    if (url.endsWith('.js')) {
      await route.fulfill({
        contentType: 'application/javascript',
        body: "window.practiceLibrary = () => '외부 라이브러리 실행됨';",
      })
    } else if (url.endsWith('.css')) {
      await route.fulfill({ contentType: 'text/css', body: 'p { color: rgb(20, 40, 60) }' })
    } else {
      await route.fulfill({
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="20" height="20" fill="blue"/></svg>',
      })
    }
  })
  await page.goto('/practice/new')
  await expect(page).toHaveURL(/\/practice\/drafts\//)
  await page
    .getByRole('textbox', { name: 'HTML 코드' })
    .fill('<main><p>리소스 연습</p><img src="' + origin + '/sample.svg" alt="연습 이미지"></main>')
  await page.getByRole('button', { name: 'Run', exact: true }).click()
  expect(requests).toHaveLength(0)
  await page
    .getByRole('region', { name: '코드에서 발견한 외부 리소스' })
    .getByRole('button', { name: '주소 확인' })
    .click()
  const panel = page.getByRole('region', { name: '외부 리소스 설정' })
  await expect(panel).toContainText('도메인 · practice-assets.example.test')
  await panel.getByRole('button', { name: '확인한 리소스 추가' }).click()
  const preview = page.frameLocator('iframe[title="내 코드 실행 화면"]')
  await expect
    .poll(() =>
      preview.getByAltText('연습 이미지').evaluate((image: HTMLImageElement) => image.naturalWidth),
    )
    .toBe(20)
  for (const [kind, file] of [
    ['scripts', '/library.js'],
    ['styles', '/theme.css'],
  ]) {
    await panel.getByRole('combobox', { name: '종류' }).selectOption(kind!)
    await panel.getByRole('textbox', { name: '리소스 URL' }).fill(origin + file)
    await expect(panel).toContainText('도메인 · practice-assets.example.test')
    await panel.getByRole('button', { name: '확인한 리소스 추가' }).click()
  }
  await page.getByRole('tab', { name: 'JS', exact: true }).click()
  await page
    .getByRole('textbox', { name: 'JavaScript 코드' })
    .fill('document.querySelector("p").textContent = window.practiceLibrary()')
  await page.getByRole('button', { name: 'Run', exact: true }).click()
  await expect(preview.locator('p')).toHaveText('외부 라이브러리 실행됨')
  await expect(preview.locator('p')).toHaveCSS('color', 'rgb(20, 40, 60)')
  await page.reload()
  await expect(preview.locator('p')).toHaveText('외부 라이브러리 실행됨')
  await expect
    .poll(() =>
      preview.getByAltText('연습 이미지').evaluate((image: HTMLImageElement) => image.naturalWidth),
    )
    .toBe(20)
  const payload = JSON.parse(await page.locator('form input[name="data"]').inputValue()) as {
    js_external: string
    css_external: string
  }
  expect(payload.js_external).toBe(origin + '/library.js')
  expect(payload.css_external).toBe(origin + '/theme.css')
  await page.getByRole('button', { name: '외부 리소스', exact: true }).click()
  await panel.getByRole('button', { name: origin + '/library.js 제거' }).click()
  await expect(preview.locator('p')).toHaveText('리소스 연습')
})

test('CodeMirror는 줄 번호·괄호 자동 닫기·검색과 파일별 실행 취소를 지원한다', async ({ page }) => {
  await page.goto('/practice/new')
  await expect(page.getByRole('textbox', { name: 'HTML 코드' })).toBeVisible()
  await expect(page.locator('.cm-lineNumbers')).toBeVisible()
  await page.getByRole('tab', { name: 'JS', exact: true }).click()
  const javascript = page.getByRole('textbox', { name: 'JavaScript 코드' })
  await javascript.fill('')
  await javascript.pressSequentially('(')
  await expect(javascript).toHaveText('()')
  await page.getByRole('tab', { name: 'CSS', exact: true }).click()
  await page.getByRole('textbox', { name: 'CSS 코드' }).fill('main { color: red; }')
  await page.getByRole('tab', { name: 'JS', exact: true }).click()
  await expect(javascript).toHaveText('()')
  await javascript.press('Control+z')
  await expect(javascript).toHaveText('')
  await javascript.press('Control+f')
  await expect(page.locator('.cm-search')).toBeVisible()
  await page.getByRole('tab', { name: 'CSS', exact: true }).click()
  await expect(page.getByRole('textbox', { name: 'CSS 코드' })).toHaveText('main { color: red; }')
})

test('좁은 화면에서는 코드와 실행 화면을 탭으로 전환한다', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/practice/new')
  await expect(page).toHaveURL(/\/practice\/drafts\/[a-f0-9-]+$/)
  await expect(page.getByRole('textbox', { name: 'HTML 코드' })).toBeVisible()
  await expect(page.locator('iframe[title="내 코드 실행 화면"]')).toHaveCount(0)
  await page.getByRole('tab', { name: '실행 화면' }).click()
  await expect(page.locator('iframe[title="내 코드 실행 화면"]')).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'HTML 코드' })).toBeHidden()
  await page.getByRole('tab', { name: '코드', exact: true }).click()
  await expect(page.locator('iframe[title="내 코드 실행 화면"]')).toHaveCount(0)
})

test('연습 화면은 뷰포트 높이에 맞고 줄바꿈·내부 스크롤과 세 방향 크기 조절이 동작한다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 900, height: 700 })
  await page.route('https://codepen.io/**/embed/**', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<p>Original preview</p>',
    }),
  )
  await page.goto('/practice/new?reference=gsap-scrollsmoother')
  const editor = page.getByRole('textbox', { name: 'HTML 코드' })
  await editor.fill(
    '<main>' + '긴문장'.repeat(100) + '</main>\n' + '<p>스크롤 확인</p>\n'.repeat(100),
  )
  const scroller = page.getByRole('region', { name: '코드 편집기' }).locator('.cm-scroller')
  await expect
    .poll(() => scroller.evaluate((element) => element.scrollHeight > element.clientHeight))
    .toBe(true)
  expect(
    await scroller.evaluate((element) => element.scrollWidth - element.clientWidth),
  ).toBeLessThanOrEqual(2)
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(701)
  const horizontal = page.getByRole('separator', { name: '원본과 내 연습 폭 조절' })
  await horizontal.focus()
  await horizontal.press('ArrowRight')
  await expect(horizontal).toHaveAttribute('aria-valuenow', '55')
  for (const name of ['내 코드와 실행 화면 높이 조절', '원본 코드와 실행 화면 높이 조절']) {
    const separator = page.getByRole('separator', { name })
    await separator.focus()
    await separator.press('ArrowDown')
    await expect(separator).toHaveAttribute('aria-valuenow', '55')
  }
  const handle = page.getByRole('separator', { name: '내 코드와 실행 화면 높이 조절' })
  const bounds = await handle.boundingBox()
  if (!bounds) throw new Error('높이 조절 핸들이 보이지 않습니다.')
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
  await page.mouse.down()
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2 + 40)
  await page.mouse.up()
  const resizedHeight = await handle.getAttribute('aria-valuenow')
  expect(resizedHeight).not.toBe('55')
  await page.reload()
  await expect(
    page.getByRole('separator', { name: '내 코드와 실행 화면 높이 조절' }),
  ).toHaveAttribute('aria-valuenow', resizedHeight!)
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.getByRole('textbox', { name: 'HTML 코드' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(845)
})

test('320px 화면에서 연습 편집기와 실행 조작이 가로로 잘리지 않는다', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto('/practice/new')
  await expect(page).toHaveURL(/\/practice\/drafts\/[a-f0-9-]+$/)
  await expect(page.getByRole('textbox', { name: 'HTML 코드' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Run', exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await page.getByRole('tab', { name: '실행 화면' }).click()
  await expect(page.locator('iframe[title="내 코드 실행 화면"]')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test('데스크톱 편집기 폭을 키보드로 조절하고 복원한다', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/practice/new')
  await expect(page).toHaveURL(/\/practice\/drafts\/[a-f0-9-]+$/)
  const divider = page.getByRole('separator', { name: '편집기와 실행 화면 폭 조절' })
  await expect(divider).toHaveAttribute('aria-valuenow', '50')
  await divider.focus()
  await divider.press('ArrowRight')
  await expect(divider).toHaveAttribute('aria-valuenow', '55')
  await page.reload()
  await expect(divider).toHaveAttribute('aria-valuenow', '55')
})

test('연습 이름을 바꾸면 새로고침과 최근 연습 목록에 유지된다', async ({ page }) => {
  await page.goto('/practice/new')
  await expect(page).toHaveURL(/\/practice\/drafts\/[a-f0-9-]+$/)
  await page.getByRole('textbox', { name: '연습 이름' }).fill('스크롤 카드 연습')
  await expect(page.getByText('저장 중', { exact: true })).toBeVisible()
  await expect(page.getByText('저장됨', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('textbox', { name: '연습 이름' })).toHaveValue('스크롤 카드 연습')
  await page.getByRole('link', { name: '연습 목록으로' }).click()
  await expect(page.getByRole('link', { name: '스크롤 카드 연습' })).toBeVisible()
})

test('초기화 전에 현재 코드를 보관하고 이전 코드로 복구한다', async ({ page }) => {
  await page.goto('/practice/new')
  await expect(page).toHaveURL(/\/practice\/drafts\/[a-f0-9-]+$/)
  await page.getByRole('textbox', { name: 'HTML 코드' }).fill('<main>복구할 내용</main>')
  await page.getByRole('button', { name: 'Run', exact: true }).click()
  page.once('dialog', (dialog) => void dialog.accept())
  await page.getByRole('button', { name: '초기화' }).click()
  await expect(page.getByRole('button', { name: '이전 코드 복구' })).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'HTML 코드' })).toHaveText(
    '<main class="stage">여기에서 시작해보세요</main>',
  )
  await page.reload()
  page.once('dialog', (dialog) => void dialog.accept())
  await page.getByRole('button', { name: '이전 코드 복구' }).click()
  await expect(page.getByRole('textbox', { name: 'HTML 코드' })).toHaveText(
    '<main>복구할 내용</main>',
  )
})

test('CodePen 내보내기는 버튼을 눌렀을 때 현재 코드를 POST한다', async ({ page }) => {
  let submitted: string | null = null
  await page.context().route('https://codepen.io/cpe/pen/define/', async (route) => {
    submitted = route.request().postData()
    await route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: '<title>CodePen test</title>',
    })
  })
  await page.goto('/practice/new')
  await expect(page).toHaveURL(/\/practice\/drafts\/[a-f0-9-]+$/)
  await page.getByRole('textbox', { name: 'HTML 코드' }).fill('<main>내 코드</main>')
  expect(submitted).toBeNull()
  const popup = page.waitForEvent('popup')
  await page.getByRole('button', { name: 'CodePen으로 보내기' }).click()
  await popup
  await expect.poll(() => submitted).not.toBeNull()
  await expect(
    page.getByRole('status').filter({ hasText: 'CodePen 새 창이 열리지 않거나 오류가 보이면' }),
  ).toBeVisible()
  await page.getByRole('button', { name: '복사 가능한 코드 보기' }).click()
  await expect(page.locator('#practice-copy-html')).toHaveValue('<main>내 코드</main>')
  const body = new URLSearchParams(submitted ?? '')
  const data = JSON.parse(body.get('data') ?? '{}') as { html: string }
  expect(data.html).toBe('<main>내 코드</main>')
})

test('손상된 초안은 삭제하지 않고 목록과 작업 공간에 오류를 표시한다', async ({ page }) => {
  await page.goto('/practice')
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('kwak-motion-practice', 1)
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction('drafts', 'readwrite')
      transaction.objectStore('drafts').put({ id: 'bad-draft', title: '손상된 초안', code: null })
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error)
    })
    db.close()
  })
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('손상된 연습 기록 1개')
  await page.goto('/practice/drafts/bad-draft')
  await expect(page.getByRole('heading', { name: '연습 공간을 열 수 없습니다.' })).toBeVisible()
  await expect(page.getByText('데이터는 삭제하지 않았습니다.')).toBeVisible()
})

test('브라우저 저장에 실패하면 자동 실행을 멈추고 코드 복사 경로를 남긴다', async ({ page }) => {
  await page.goto('/practice/new')
  await expect(page).toHaveURL(/\/practice\/drafts\/[a-f0-9-]+$/)
  await page.evaluate(() => {
    Object.defineProperty(IDBObjectStore.prototype, 'put', {
      configurable: true,
      value: () => {
        throw new DOMException('Storage full', 'QuotaExceededError')
      },
    })
  })
  await page.getByRole('textbox', { name: 'HTML 코드' }).fill('<main>잃으면 안 되는 코드</main>')
  await page.getByRole('button', { name: 'Run', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('브라우저에 코드를 저장하지 못했습니다')
  await expect(page.getByRole('button', { name: '자동 실행 꺼짐' })).toHaveAttribute(
    'aria-pressed',
    'false',
  )
  await page.getByRole('button', { name: '코드 복사' }).click()
  await expect(page.locator('#practice-copy-html')).toHaveValue('<main>잃으면 안 되는 코드</main>')
  await page.getByRole('button', { name: '닫기' }).click()
  await page.getByRole('button', { name: '저장 없이 한 번 실행' }).click()
  await expect(page.frameLocator('iframe[title="내 코드 실행 화면"]').locator('main')).toHaveText(
    '잃으면 안 되는 코드',
  )
})

test('연습 코드가 부모 앱에 접근하지 못하고 네트워크 요청이 차단된다', async ({ page }) => {
  await page.goto('/practice/new')
  await expect(page).toHaveURL(/\/practice\/drafts\/[a-f0-9-]+$/)
  const requests: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/api/v1/health')) requests.push(request.url())
  })
  await page.getByRole('tab', { name: 'JS' }).click()
  await page
    .getByRole('textbox', { name: 'JavaScript 코드' })
    .fill(
      "try { parent.document.title = 'unsafe' } catch { console.log('parent blocked') }; try { localStorage.getItem('kwak-motion:theme') } catch { console.log('storage blocked') }; try { top.location.href = '/api/v1/health' } catch { console.log('top blocked') }; try { console.log(window.open('/api/v1/health') ? 'popup opened' : 'popup blocked') } catch { console.log('popup blocked') }; const form = document.createElement('form'); form.action = '/api/v1/health'; document.body.append(form); form.submit(); fetch('/api/v1/health').catch(() => console.log('network blocked'))",
    )
  await page.getByRole('button', { name: 'Run', exact: true }).click()
  const consoleButton = page.getByRole('button', { name: /^Console/ })
  await expect(consoleButton).toContainText(/Console [1-9]/)
  if ((await consoleButton.getAttribute('aria-expanded')) === 'false') await consoleButton.click()
  await expect(page.getByRole('log')).toContainText('parent blocked')
  await expect(page.getByRole('log')).toContainText('storage blocked')
  await expect(page.getByRole('log')).toContainText('top blocked')
  await expect(page.getByRole('log')).toContainText('popup blocked')
  await expect(page.getByRole('log')).toContainText('network blocked')
  expect(await page.title()).not.toBe('unsafe')
  await expect(page).toHaveURL(/\/practice\/drafts\/[a-f0-9-]+$/)
  expect(requests).toHaveLength(0)
  await expect(page.locator('iframe[title="내 코드 실행 화면"]')).toHaveAttribute(
    'sandbox',
    'allow-scripts',
  )
})

test('연습 코드가 iframe을 앱 API로 이동시키면 접근을 거절한다', async ({ page }) => {
  await page.goto('/practice/new')
  await expect(page).toHaveURL(/\/practice\/drafts\/[a-f0-9-]+$/)
  await page.getByRole('tab', { name: 'JS' }).click()
  await page
    .getByRole('textbox', { name: 'JavaScript 코드' })
    .fill("location.href = '/api/v1/health'")
  const denied = page.waitForResponse((response) => response.url().includes('/api/v1/health'))
  await page.getByRole('button', { name: 'Run', exact: true }).click()
  const response = await denied
  expect(response.status()).toBe(403)
  expect(response.headers()['x-frame-options']).toBe('DENY')
})

test('연습 코드가 파일 다운로드를 시작하지 못한다', async ({ page }) => {
  await page.goto('/practice/new')
  await expect(page).toHaveURL(/\/practice\/drafts\/[a-f0-9-]+$/)
  const downloads: string[] = []
  page.on('download', (download) => downloads.push(download.suggestedFilename()))
  await page.getByRole('tab', { name: 'JS' }).click()
  await page
    .getByRole('textbox', { name: 'JavaScript 코드' })
    .fill(
      "const link = document.createElement('a'); link.href = 'data:text/plain,blocked'; link.download = 'blocked.txt'; document.body.append(link); link.click(); console.log('download attempted')",
    )
  await page.getByRole('button', { name: 'Run', exact: true }).click()
  const consoleButton = page.getByRole('button', { name: /^Console/ })
  await expect(consoleButton).toContainText(/Console [1-9]/)
  if ((await consoleButton.getAttribute('aria-expanded')) === 'false') await consoleButton.click()
  await expect(page.getByRole('log')).toContainText('download attempted')
  await page.waitForTimeout(300)
  expect(downloads).toEqual([])
  await expect(page).toHaveURL(/\/practice\/drafts\/[a-f0-9-]+$/)
  await expect(page.locator('iframe[title="내 코드 실행 화면"]')).toHaveAttribute(
    'sandbox',
    'allow-scripts',
  )
})

test('이전 실행에서 늦게 발생한 로그가 새 실행 화면에 섞이지 않는다', async ({ page }) => {
  await page.goto('/practice/new')
  await expect(page).toHaveURL(/\/practice\/drafts\/[a-f0-9-]+$/)
  await page.getByRole('tab', { name: 'JS' }).click()
  const editor = page.getByRole('textbox', { name: 'JavaScript 코드' })
  await editor.fill("setTimeout(() => console.log('stale run'), 700)")
  await page.getByRole('button', { name: 'Run', exact: true }).click()
  await editor.fill("console.log('current run')")
  await page.getByRole('button', { name: 'Run', exact: true }).click()
  const consoleButton = page.getByRole('button', { name: /^Console/ })
  await expect(consoleButton).toContainText(/Console [1-9]/)
  if ((await consoleButton.getAttribute('aria-expanded')) === 'false') await consoleButton.click()
  await expect(page.getByRole('log')).toContainText('current run')
  await page.waitForTimeout(800)
  await expect(page.getByRole('log')).not.toContainText('stale run')
})

test('코드 오류를 Console에 표시하고 고친 코드를 다시 실행한다', async ({ page }) => {
  await page.goto('/practice/new')
  await expect(page).toHaveURL(/\/practice\/drafts\/[a-f0-9-]+$/)
  await page.getByRole('tab', { name: 'JS' }).click()
  const editor = page.getByRole('textbox', { name: 'JavaScript 코드' })
  await editor.fill("throw new Error('practice failure')")
  await page.getByRole('button', { name: 'Run', exact: true }).click()
  await expect(page.getByText('코드 오류')).toBeVisible()
  await expect(page.getByRole('log')).toContainText('practice failure')
  await editor.fill("console.log('practice recovered')")
  await page.getByRole('button', { name: 'Run', exact: true }).click()
  await expect(page.getByText('정상 실행')).toBeVisible()
  await expect(page.getByRole('log')).toContainText('practice recovered')
  await expect(page.getByRole('log')).not.toContainText('practice failure')
})

test('비동기 오류의 메시지를 Console에 표시한다', async ({ page }) => {
  await page.goto('/practice/new')
  await expect(page).toHaveURL(/\/practice\/drafts\/[a-f0-9-]+$/)
  await page.getByRole('tab', { name: 'JS' }).click()
  await page
    .getByRole('textbox', { name: 'JavaScript 코드' })
    .fill("Promise.reject(new Error('async practice failure'))")
  await page.getByRole('button', { name: 'Run', exact: true }).click()
  await expect(page.getByText('코드 오류')).toBeVisible()
  await expect(page.getByRole('log')).toContainText('async practice failure')
})

test('구문 오류를 코드 오류로 표시한다', async ({ page }) => {
  await page.goto('/practice/new')
  await expect(page).toHaveURL(/\/practice\/drafts\/[a-f0-9-]+$/)
  await page.getByRole('tab', { name: 'JS' }).click()
  await page.getByRole('textbox', { name: 'JavaScript 코드' }).fill('const broken = ;')
  await page.getByRole('button', { name: 'Run', exact: true }).click()
  await expect(page.getByText('코드 오류')).toBeVisible()
  await expect(page.getByRole('log')).not.toContainText('Script error.')
})

test('HTML 이벤트 속성에서 사용자 JavaScript 함수를 호출할 수 있다', async ({ page }) => {
  await page.goto('/practice/new')
  await expect(page).toHaveURL(/\/practice\/drafts\/[a-f0-9-]+$/)
  await page
    .getByRole('textbox', { name: 'HTML 코드' })
    .fill('<button onclick="changeText()">누르기</button><p>기다림</p>')
  await page.getByRole('tab', { name: 'JS' }).click()
  await page
    .getByRole('textbox', { name: 'JavaScript 코드' })
    .fill("function changeText() { document.querySelector('p').textContent = '실행됨' }")
  await page.getByRole('button', { name: 'Run', exact: true }).click()
  const preview = page.frameLocator('iframe[title="내 코드 실행 화면"]')
  await preview.getByRole('button', { name: '누르기' }).click()
  await expect(preview.locator('p')).toHaveText('실행됨')
})

test('미확보 코드는 임베드로 대체하지 않고 실행 참고와 내 편집기를 제공한다', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.route('**/api/v1/examples/gsap-scrollsmoother', async (route) => {
    const response = await route.fetch()
    const json = await response.json()
    json.data.preview.kind = 'codepen'
    await route.fulfill({ response, json })
  })
  await page.route('https://codepen.io/**/embed/**', (route) =>
    route.fulfill({
      contentType: 'text/html; charset=utf-8',
      body:
        new URL(route.request().url()).searchParams.get('default-tab') === 'html'
          ? '<pre>원본 HTML</pre>'
          : '<p>원본 애니메이션</p>',
    }),
  )
  await page.goto('/examples/gsap-scrollsmoother')
  await page.getByRole('link', { name: '연습하기', exact: true }).click()
  const original = page.getByRole('region', { name: '원본 참고' })
  const editor = page.getByRole('textbox', { name: 'HTML 코드' })
  await expect(original.getByRole('link', { name: 'CodePen에서 열기' })).toBeVisible()
  await expect(original.locator('iframe[title="원본 코드"]')).toHaveCount(0)
  await expect(original.getByText('이 예제의 원본 코드는 아직 확보하지 못했습니다.')).toBeVisible()
  await expect(original.frameLocator('iframe[title="원본 실행 화면"]').locator('p')).toHaveText(
    '원본 애니메이션',
  )
  expect((await original.boundingBox())?.x).toBeLessThan((await editor.boundingBox())?.x ?? 0)
  await expect(editor).not.toHaveText(/원본 HTML/)
  await editor.fill('<main>따라 친 코드</main>')
  await expect(page.frameLocator('iframe[title="내 코드 실행 화면"]').locator('main')).toHaveText(
    '따라 친 코드',
  )
  for (const width of [900, 640]) {
    await page.setViewportSize({ width, height: 900 })
    await expect(original).toBeVisible()
    await expect(original.locator('iframe')).toHaveCount(1)
    await expect(editor).toBeVisible()
    await expect(page.getByRole('tab', { name: '원본', exact: true })).toBeHidden()
    expect((await original.boundingBox())?.x).toBeLessThan((await editor.boundingBox())?.x ?? 0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    )
  }
})

test('원본 코드의 전체 선택과 복사는 현재 파일에 한정되고 내 코드는 별도로 편집한다', async ({
  page,
}) => {
  const root = '/runtime/gsap-scrollsmoother/selection-test/'
  const html =
    '<!doctype html>\n<html><head><link rel="stylesheet" href="style.css"></head>\n<body>\n' +
    Array.from({ length: 100 }, (_, index) => `<p>원본 ${index}</p>`).join('\n') +
    '\n<script src="https://external.invalid/never-fetch.js"></script>' +
    '<script>window.sourceExecuted = true</script></body></html>'
  const css = 'p {\n  color: rebeccapurple;\n}\n'
  await page.route('**/api/v1/examples/gsap-scrollsmoother', async (route) => {
    const response = await route.fetch()
    const json = await response.json()
    json.data.preview = {
      ...json.data.preview,
      kind: 'internal',
      runtimeUrl: root + 'index.html',
      version: 'selection-test',
    }
    await route.fulfill({ response, json })
  })
  await page.route('**/runtime/gsap-scrollsmoother/selection-test/**', (route) =>
    route.fulfill({
      contentType: route.request().url().endsWith('.css') ? 'text/css' : 'text/html',
      body:
        route.request().resourceType() === 'document'
          ? '<p>격리된 원본 실행</p>'
          : route.request().url().endsWith('.css')
            ? css
            : html,
    }),
  )
  await page.route('https://codepen.io/**/embed/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<p>원본 실행 참고</p>' }),
  )
  const externalRequests: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('external.invalid')) externalRequests.push(request.url())
  })
  await page.goto('/practice/new?reference=gsap-scrollsmoother')
  const original = page.getByRole('textbox', { name: '원본 코드', exact: true })
  await expect(original).toBeVisible()
  await expect(original).toHaveAttribute('aria-readonly', 'true')
  await expect(original).toHaveAttribute('contenteditable', 'false')
  await expect(
    page.getByRole('combobox', { name: '원본 코드 파일' }).locator('option'),
  ).toHaveCount(2)
  const copyAll = async () => {
    // Read the native copy event after CodeMirror fills it. This also works in
    // Firefox, which cannot grant Chromium's clipboard-read permission.
    await page.evaluate(() => {
      document.documentElement.removeAttribute('data-test-copied-code')
      document.addEventListener(
        'copy',
        (event) => {
          document.documentElement.setAttribute(
            'data-test-copied-code',
            event.clipboardData?.getData('text/plain') ?? '',
          )
        },
        { once: true },
      )
    })
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.press('ControlOrMeta+c')
    return page.evaluate(() => document.documentElement.getAttribute('data-test-copied-code'))
  }
  await original.click()
  expect(await copyAll()).toBe(html)
  // Repeating select-all must never expand to headings, file controls or the other editor.
  expect(await copyAll()).toBe(html)
  await page.keyboard.press('x')
  expect(await copyAll()).toBe(html)
  await page.getByRole('combobox', { name: '원본 코드 파일' }).selectOption({ label: 'style.css' })
  await expect(original).toContainText('color: rebeccapurple;')
  await original.click()
  expect(await copyAll()).toBe(css)
  const mine = page.getByRole('textbox', { name: 'HTML 코드', exact: true })
  await mine.fill('<main>내 연습만 선택</main>')
  expect(await copyAll()).toBe('<main>내 연습만 선택</main>')
  expect(await page.evaluate(() => Object.hasOwn(window, 'sourceExecuted'))).toBe(false)
  expect(externalRequests).toEqual([])
  await expect(page.locator('iframe[title="원본 실행 화면"]')).toHaveAttribute(
    'src',
    root + 'index.html',
  )
  await expect(page.locator('iframe[title="원본 실행 화면"]')).toHaveAttribute(
    'sandbox',
    'allow-scripts',
  )
})

test('모바일 미확보 원본은 안내와 실행 화면만 표시하고 내 코드를 보존한다', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.route('**/api/v1/examples/gsap-scrollsmoother', async (route) => {
    const response = await route.fetch()
    const json = await response.json()
    json.data.preview.kind = 'codepen'
    json.data.preview.embedUrl = 'https://codepen.io/editor/example/embed/abc?default-tab=result'
    await route.fulfill({ response, json })
  })
  await page.route('https://codepen.io/**/embed/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<p>CodePen</p>' }),
  )
  await page.goto('/examples/gsap-scrollsmoother')
  await page.getByRole('link', { name: '연습하기', exact: true }).click()
  const editor = page.getByRole('textbox', { name: 'HTML 코드' })
  await editor.fill('<main>모바일 연습</main>')
  await page.getByRole('tab', { name: '원본', exact: true }).click()
  const frames = page.getByRole('region', { name: '원본 참고' }).locator('iframe')
  await expect(frames).toHaveCount(1)
  await expect(page.getByText('이 예제의 원본 코드는 아직 확보하지 못했습니다.')).toBeVisible()
  await expect(frames.last()).toHaveAttribute('src', /default-tab=result/)
  await page.getByRole('tab', { name: '코드', exact: true }).click()
  await expect(frames).toHaveCount(0)
  await expect(editor).toHaveText('<main>모바일 연습</main>')
  await page.getByRole('button', { name: 'Run', exact: true }).click()
  await expect(page.frameLocator('iframe[title="내 코드 실행 화면"]').locator('main')).toHaveText(
    '모바일 연습',
  )
})

test('연속된 실행 환경 중단 뒤 자동 실행을 멈추고 정상 실행으로 복구한다', async ({ page }) => {
  test.setTimeout(40_000)
  await page.goto('/practice/new')
  await expect(page).toHaveURL(/\/practice\/drafts\/[a-f0-9-]+$/)
  await page.getByRole('tab', { name: 'JS' }).click()
  await page.getByRole('textbox', { name: 'JavaScript 코드' }).fill('window.setInterval = () => 0')
  const run = page.getByRole('button', { name: 'Run', exact: true })
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await run.click()
    await expect(page.getByText('정상 실행')).toBeVisible()
    await expect(page.getByText('응답 없음')).toBeVisible({ timeout: 8_000 })
  }
  await expect(page.getByRole('button', { name: '자동 실행 꺼짐' })).toHaveAttribute(
    'aria-pressed',
    'false',
  )
  await expect(page.getByRole('alert')).toContainText('연속 3회 응답하지 않아')
  await page.getByRole('textbox', { name: 'JavaScript 코드' }).fill('console.log("다시 실행됨")')
  await run.click()
  await expect(page.getByText('정상 실행')).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0, { timeout: 5_000 })
})

test('과도한 Console 출력을 50개와 메시지당 500자로 제한한다', async ({ page }) => {
  await page.goto('/practice/new')
  await expect(page).toHaveURL(/\/practice\/drafts\/[a-f0-9-]+$/)
  await page.getByRole('tab', { name: 'JS' }).click()
  await page
    .getByRole('textbox', { name: 'JavaScript 코드' })
    .fill('for (let i = 0; i < 100; i++) console.log(String(i).padStart(3, "0") + "x".repeat(600))')
  await page.getByRole('button', { name: 'Run', exact: true }).click()
  await page.getByRole('button', { name: 'Console 50' }).click()
  const entries = page.getByRole('log').locator('p')
  await expect(entries).toHaveCount(50)
  expect((await entries.first().textContent())?.length).toBeLessThanOrEqual(500)
  await expect(entries.last()).toContainText('099')
})

test('화면 설정 저장소가 막혀도 IndexedDB 초안을 편집하고 실행한다', async ({ page }) => {
  await page.goto('/practice/new')
  await expect(page).toHaveURL(/\/practice\/drafts\/[a-f0-9-]+$/)
  await page.addInitScript(() => {
    const read = Storage.prototype.getItem
    const write = Storage.prototype.setItem
    Storage.prototype.getItem = function (key) {
      if (key.startsWith('kwak-motion:practice')) throw new DOMException('Blocked', 'SecurityError')
      return read.call(this, key)
    }
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith('kwak-motion:practice')) throw new DOMException('Blocked', 'SecurityError')
      return write.call(this, key, value)
    }
  })
  await page.reload()
  await page.getByRole('textbox', { name: 'HTML 코드' }).fill('<main>저장소 분리</main>')
  await page.getByRole('button', { name: '자동 실행 켜짐' }).click()
  await page.getByRole('button', { name: 'Run', exact: true }).click()
  await expect(page.frameLocator('iframe[title="내 코드 실행 화면"]').locator('main')).toHaveText(
    '저장소 분리',
  )
  await expect(page.getByText('저장됨', { exact: true })).toBeVisible()
})
