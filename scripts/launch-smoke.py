#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Дымовая приёмка запуска dev2026.ru.

Проверяет локальный сайт (по умолчанию http://127.0.0.1:8899).
Живые заявки не отправляет: чужие адреса глушатся, ответ сервера подменяется.
Прод не меняет. С флагом --live только открывает страницы на https://dev2026.ru.

Перед этим в папке сайта:
    python -m http.server 8899
Запуск:
    python scripts/launch-smoke.py
    python scripts/launch-smoke.py --live
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path
from urllib.parse import urljoin, urlparse

ROOT = Path(__file__).resolve().parents[1]
SERVICE_PATHS = [
    "/services/",
    "/services/telegram-bots/",
    "/services/telegram-bots/ai-bots/",
    "/services/ai-implementation/",
    "/services/ai-assistants/",
    "/services/ai-agents/",
    "/services/web-development/",
]
# Страницы услуг, где сейчас есть форма заявки (хаб /services/ — без формы).
SERVICE_FORM_PATHS = [p for p in SERVICE_PATHS if p != "/services/"]
CASE_PATHS = [
    "/cases/ai-bot-telegram/",
    "/cases/vpn-bot-telegram/",
    "/cases/ai-assistant-business/",
    "/cases/razrabotka-ii-agentov-ai-platforma/",
    "/cases/ii-v-prodazhi-b2b-rassylki/",
    "/cases/b2b-outreach-landing/",
    "/cases/telegram-bot-dlya-treydinga/",
]

RESULTS: list[tuple[str, str, str]] = []
LEAD_POSTS: list[dict] = []


def out(text: str) -> None:
    print(text, flush=True)


def add(gate: str, status: str, text: str) -> None:
    RESULTS.append((gate, status, text))
    out(f"{status:4}  {gate:5}  {text}")


def fetch(url: str, limit: int = 2_000_000) -> tuple[int, str, bytes]:
    req = urllib.request.Request(url, headers={"User-Agent": "dev2026-launch-smoke"})
    try:
        with urllib.request.urlopen(req, timeout=20) as res:
            return res.status, res.geturl(), res.read(limit)
    except urllib.error.HTTPError as err:
        raw = err.read(limit) if err.fp else b""
        return err.code, url, raw


def norm_path(path: str) -> str:
    path = path.split("?", 1)[0].split("#", 1)[0]
    if path.endswith("/index.html"):
        path = path[: -len("index.html")]
    if not path.endswith("/"):
        path += "/"
    return path


def same_path(wanted: str, final_url: str) -> bool:
    return norm_path(urlparse(final_url).path or "/") == norm_path(wanted)


def title_of(raw: bytes) -> str:
    match = re.search(br"<title[^>]*>(.*?)</title>", raw, re.I | re.S)
    if not match:
        return ""
    return re.sub(r"\s+", " ", match.group(1).decode("utf-8", "ignore")).strip()


def is_local(base: str) -> bool:
    host = (urlparse(base).hostname or "").lower()
    return host in {"127.0.0.1", "localhost"}


def guard(route) -> None:
    """Чужие заявки и Telegram не выпускаем из браузера проверки."""
    req = route.request
    url = req.url
    host = (urlparse(url).hostname or "").lower()
    lead = "/api/leads" in url or host in {"snoviai.ru", "153.80.242.53"}
    if req.method == "POST" and lead:
        body_text = req.post_data or ""
        website = ""
        try:
            website = str(json.loads(body_text).get("website") or "")
        except json.JSONDecodeError:
            website = ""
        LEAD_POSTS.append({"url": url, "website": website, "body": body_text})
        if website.strip():
            payload = {"error": "отклонено проверкой"}
            status = 400
        else:
            payload = {"ok": True, "mocked": True}
            status = 200
        route.fulfill(
            status=status,
            headers={"Content-Type": "application/json; charset=utf-8"},
            body=json.dumps(payload, ensure_ascii=False),
        )
        return
    if host in {"t.me", "api.telegram.org", "snoviai.ru", "153.80.242.53"}:
        route.abort()
        return
    if req.method == "POST" and host not in {"127.0.0.1", "localhost", ""}:
        route.abort()
        return
    route.continue_()


def gate_color(name: str) -> str:
    rows = [item for item in RESULTS if item[0] == name]
    if any(item[1] == "FAIL" for item in rows):
        return "RED"
    if any(item[1] == "SKIP" for item in rows):
        return "YELLOW"
    if any(item[1] == "PASS" for item in rows):
        return "GREEN"
    return "RED"


def check_fast_bites(js_text: str, gate: str = "L01") -> None:
    match = re.search(r"const\s+TEMP_FAST_BITES\s*=\s*(true|false)", js_text)
    if not match:
        add(gate, "FAIL", "в js/gm-arcade.js не найдена строка TEMP_FAST_BITES")
        return
    if match.group(1) == "true":
        add(gate, "FAIL", "TEMP_FAST_BITES включён (true). Перед продом нужен false")
        return
    add(gate, "PASS", "TEMP_FAST_BITES выключен")


def check_urls(base: str, live: bool) -> None:
    gate_home = "L01"
    status, final, raw = fetch(urljoin(base, "/"))
    robot = b"robot-scroll-hero" in raw or b"robotScrollHero" in raw
    hud = b"hudLeadForm" in raw or b"gm-hero" in raw
    label = "прод" if live else "локальная главная"
    if status != 200:
        add(gate_home, "FAIL", f"{label}: главная ответила {status}")
    else:
        add(gate_home, "PASS", f"{label}: главная отвечает 200")
        if robot and not hud:
            add(gate_home, "FAIL", f"{label}: открывается чёрный экран робота, не HUD")
        elif hud and not robot:
            add(gate_home, "PASS", f"{label}: на главной светлый HUD")
        else:
            add(gate_home, "FAIL", f"{label}: неясно, HUD это или старая главная")

    if not live:
        preview, _, preview_raw = fetch(urljoin(base, "/hud-main.html"))
        if preview == 200 and (b"hudLeadForm" in preview_raw or b"gm-hero" in preview_raw):
            add("L01", "PASS", "макет hud-main.html открывается")
        else:
            add("L01", "FAIL", f"hud-main.html ответил {preview}")
        js_status, _, js_raw = fetch(urljoin(base, "/js/gm-arcade.js"))
        if js_status != 200:
            add("L01", "FAIL", f"js/gm-arcade.js ответил {js_status}")
        else:
            check_fast_bites(js_raw.decode("utf-8", "ignore"))
        disk_js = ROOT / "js" / "gm-arcade.js"
        if disk_js.exists():
            disk = disk_js.read_text(encoding="utf-8", errors="ignore")
            net = js_raw.decode("utf-8", "ignore")
            if "TEMP_FAST_BITES" in disk and "TEMP_FAST_BITES" in net:
                disk_flag = re.search(r"const\s+TEMP_FAST_BITES\s*=\s*(true|false)", disk)
                net_flag = re.search(r"const\s+TEMP_FAST_BITES\s*=\s*(true|false)", net)
                if disk_flag and net_flag and disk_flag.group(1) != net_flag.group(1):
                    add("L01", "FAIL", "флаг укусов в файле и по адресу сервера различается")

    titles: dict[str, list[str]] = {}
    for path in SERVICE_PATHS:
        code, final, raw = fetch(urljoin(base, path))
        kept = same_path(path, final)
        title = title_of(raw)
        where = "прод" if live else "локально"
        if code == 404 or code >= 400:
            add("L03", "FAIL", f"{where} {path} → {code}")
        elif not kept:
            add("L03", "FAIL", f"{where} {path} ушёл на другой адрес: {final}")
        elif not title:
            add("L03", "FAIL", f"{where} {path} без заголовка страницы")
        else:
            add("L03", "PASS", f"{where} {path} → {code}, адрес сохранился")
            titles.setdefault(title, []).append(path)
        if not live and path in SERVICE_FORM_PATHS and b"data-lead-form" not in raw:
            add("L01", "FAIL", f"на {path} нет формы заявки (data-lead-form)")

    dups = {title: paths for title, paths in titles.items() if len(paths) > 1}
    if dups and not live:
        joined = "; ".join(f"{title}: {', '.join(paths)}" for title, paths in dups.items())
        add("L03", "FAIL", f"одинаковый заголовок у разных услуг — {joined}")

    if not live:
        for path in CASE_PATHS:
            code, final, _raw = fetch(urljoin(base, path))
            if code >= 400 or not same_path(path, final):
                add("L01", "INFO", f"кейс {path} → {code} ({final})")

    robots_code, _, robots = fetch(urljoin(base, "/robots.txt"))
    robots_text = robots.decode("utf-8", "ignore")
    if robots_code != 200:
        add("L03", "FAIL", f"robots.txt → {robots_code}")
    elif "Sitemap:" not in robots_text or "sitemap.xml" not in robots_text:
        add("L03", "FAIL", "в robots.txt нет ссылки на карту сайта")
    elif re.search(r"(?m)^Disallow:\s*/\s*$", robots_text) or "Disallow: /services" in robots_text:
        add("L03", "FAIL", "robots.txt закрывает сайт или раздел услуг")
    else:
        add("L03", "PASS", "robots.txt открыт и указывает карту сайта")

    map_code, _, sitemap = fetch(urljoin(base, "/sitemap.xml"))
    sitemap_text = sitemap.decode("utf-8", "ignore")
    if map_code != 200:
        add("L03", "FAIL", f"sitemap.xml → {map_code}")
    else:
        missing = [path for path in SERVICE_PATHS if f"dev2026.ru{path}" not in sitemap_text]
        if missing:
            add("L03", "FAIL", "в карте сайта нет: " + ", ".join(missing))
        else:
            add("L03", "PASS", "все URL услуг есть в sitemap.xml")


def find_oops_files() -> list[Path]:
    found: list[Path] = []
    candidates = list(ROOT.glob("*.html")) + list(ROOT.glob("lab/*.html"))
    for path in candidates:
        if path.name.lower() in {"index.html", "hud-main.html", "cinema-main.html"}:
            continue
        try:
            text = path.read_text(encoding="utf-8", errors="ignore")
        except OSError:
            continue
        if "Упс" in text and ("Вернуться" in text or "главн" in text.lower()):
            found.append(path)
    return found


def overflow_report(page) -> dict:
    return page.evaluate(
        """() => {
      const w = window.innerWidth;
      const bad = [];
      document.querySelectorAll('a,button,input,textarea,h1,h2').forEach((el) => {
        if (el.closest('#gmChomp, .gm-fx, .gm-crumb, .gm-exit')) return;
        if (el.matches('.hp, .hp-field, [name="website"]')) return;
        const s = getComputedStyle(el);
        if (s.display === 'none' || s.visibility === 'hidden') return;
        const r = el.getBoundingClientRect();
        if (r.width < 8 || r.height < 8) return;
        if (r.left < -8 || r.right > w + 8) {
          const name = el.id || el.getAttribute('aria-label') || String(el.className || el.tagName);
          bad.push(String(name).slice(0, 50) + ' ' + Math.round(r.left) + '..' + Math.round(r.right));
        }
      });
      return {w, scroll: document.documentElement.scrollWidth, bad: bad.slice(0, 8)};
    }"""
    )


def click_reaches(page, selector: str) -> dict:
    return page.evaluate(
        """(sel) => {
      const el = document.querySelector(sel);
      if (!el) return {ok: false, reason: 'нет элемента'};
      el.scrollIntoView({block: 'center', inline: 'nearest', behavior: 'instant'});
      const r = el.getBoundingClientRect();
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      if (x < 1 || y < 1 || x > window.innerWidth - 1 || y > window.innerHeight - 1) {
        return {ok: false, reason: 'вне экрана', left: Math.round(r.left), top: Math.round(r.top)};
      }
      const top = document.elementFromPoint(x, y);
      const chomp = document.getElementById('gmChomp');
      const blocked = !!(chomp && top && (top === chomp || chomp.contains(top)));
      const inside = !!(top && (top === el || el.contains(top)));
      const pe = chomp ? getComputedStyle(chomp).pointerEvents : '';
      return {ok: inside && !blocked, blocked, inside, pe, top: top ? top.tagName : ''};
    }""",
        selector,
    )


def check_hud_behavior(page, base: str) -> None:
    page.goto(urljoin(base, "/hud-main.html"), wait_until="domcontentloaded")
    page.wait_for_selector("#hudLeadForm", timeout=8000)
    html = page.content()
    missing = []
    if "js/leads.js" not in html:
        missing.append("нет js/leads.js")
    if "data-lead-form" not in html:
        missing.append("нет метки data-lead-form")
    if "contact-value-input" not in html:
        missing.append("поле контакта не того класса, который ждёт общий скрипт")
    if 'data-channel="phone"' not in html:
        missing.append("нет каналов Telegram / телефон / почта")
    if 'name="pdn"' not in html:
        missing.append("нет согласия на обработку данных")
    if missing:
        add("L01", "FAIL", "форма HUD ещё не как на сайте: " + "; ".join(missing))
    else:
        add("L01", "PASS", "форма HUD подключена к общему скрипту заявок")

    honey = page.evaluate(
        """() => {
      const el = document.querySelector('#hudLeadForm input[name="website"]');
      if (!el) return {ok: false};
      const r = el.getBoundingClientRect();
      return {ok: true, off: r.left < -100 || r.width < 2};
    }"""
    )
    if not honey.get("ok"):
        add("L01", "FAIL", "у формы HUD нет скрытого поля-ловушки website")
    elif not honey.get("off"):
        add("L01", "FAIL", "ловушка website на HUD видна человеку")
    else:
        add("L01", "PASS", "ловушка website на HUD спрятана")

    pe = page.evaluate(
        """() => {
      const el = document.getElementById('gmChomp');
      if (!el) return {missing: true};
      const s = getComputedStyle(el);
      return {
        missing: false,
        pe: s.pointerEvents,
        inline: el.style.pointerEvents,
        hidden: s.display === 'none' || s.visibility === 'hidden'
      };
    }"""
    )
    if pe.get("missing"):
        add("L01", "FAIL", "пакмен #gmChomp не найден")
    elif pe.get("hidden"):
        add("L01", "PASS", "пакмен скрыт и клики не перехватывает")
    elif pe.get("pe") == "none" or pe.get("inline") == "none":
        add("L01", "PASS", "у пакмена pointer-events: none")
    else:
        add("L01", "FAIL", f"пакмен может перехватывать клики (pointer-events: {pe.get('pe')})")

    for selector, name in (
        (".gm-nav a.gm-btn", "кнопка в шапке"),
        ("#hudLeadForm button[type=submit]", "кнопка отправки"),
    ):
        hit = click_reaches(page, selector)
        if hit.get("ok"):
            add("L01", "PASS", f"{name} кликабельна, пакмен её не закрывает")
        else:
            add("L01", "FAIL", f"{name} не принимает клик ({hit})")

    uses_leads = "js/leads.js" in html and "data-lead-form" in html
    if uses_leads:
        exercise_lead_form(page, "#hudLeadForm", gate="L01", label="HUD")
        opened = page.evaluate("() => window.__opened || []")
        if opened:
            add("L01", "FAIL", "форма HUD открыла Telegram напрямую: " + opened[0][:80])
        else:
            add("L01", "PASS", "форма HUD не открывает личный Telegram")
    else:
        before = len(LEAD_POSTS)
        page.evaluate(
            """() => {
          const form = document.querySelector('#hudLeadForm');
          form.querySelector('[name=website]').value = 'spam';
          form.querySelector('[name=name]').value = 'Тест';
          form.querySelector('[name=contact]').value = '@smoke';
          form.requestSubmit();
        }"""
        )
        page.wait_for_timeout(300)
        opened = page.evaluate("() => window.__opened || []")
        if opened or len(LEAD_POSTS) > before:
            add("L01", "FAIL", "ловушка не остановила отправку с HUD")
        else:
            add("L01", "PASS", "если ловушка заполнена, HUD ничего не открывает и никуда не шлёт")
        page.evaluate("() => { window.__opened = []; document.querySelector('#hudLeadForm').reset(); }")
        page.evaluate(
            """() => {
          const form = document.querySelector('#hudLeadForm');
          form.querySelector('[name=name]').value = 'Тест';
          form.querySelector('[name=contact]').value = '@smoke';
          form.requestSubmit();
        }"""
        )
        page.wait_for_timeout(400)
        opened = page.evaluate("() => window.__opened || []")
        if len(LEAD_POSTS) > before:
            add("L01", "FAIL", "HUD вызвал сервер заявок, хотя скрипт заявок не подключён")
        elif not opened:
            add("L01", "FAIL", "заполненная форма HUD не показала ни успех, ни черновик")
        elif "t.me/" not in opened[0]:
            add("L01", "FAIL", "форма HUD открыла неожиданный адрес")
        else:
            add(
                "L01",
                "INFO",
                "сейчас HUD только открывает черновик Telegram и не показывает ответ сервера",
            )
            add("L01", "PASS", "проверка не переходила в Telegram, вкладка перехвачена")

    try:
        page.wait_for_function(
            "() => (document.querySelector('#gmFeature')?.innerText || '').trim().length > 15",
            timeout=8000,
        )
        before_count = page.locator("#gmCount").inner_text().strip()
        page.locator("#gmNext").click()
        page.wait_for_function(
            "(prev) => (document.querySelector('#gmCount')?.innerText || '').trim() !== prev",
            arg=before_count,
            timeout=4000,
        )
        add("L01", "PASS", "стрелка кейса срабатывает")
    except Exception as err:  # noqa: BLE001 — фиксируем сбой клика, не роняем весь прогон
        add("L01", "FAIL", f"клик по кейсам не сработал ({err.__class__.__name__})")

    try:
        page.locator('.gm-pick[data-pick="bots"]').click()
        page.wait_for_selector("#gmBriefOut:not([hidden])", timeout=4000)
        add("L01", "PASS", "кнопка «Бот / Mini App» отвечает")
    except Exception as err:  # noqa: BLE001
        add("L01", "FAIL", f"кнопка брифа не отвечает ({err.__class__.__name__})")

    for width in (360, 390, 768):
        page.set_viewport_size({"width": width, "height": 800})
        page.goto(urljoin(base, "/hud-main.html"), wait_until="domcontentloaded")
        page.wait_for_selector("#hudLeadForm", timeout=8000)
        report = overflow_report(page)
        if report["scroll"] > report["w"] + 2 or report["bad"]:
            extra = ", ".join(report["bad"]) if report["bad"] else "страница шире экрана"
            add("L01m", "FAIL", f"ширина {width}: горизонтальный выезд — {extra}")
        else:
            add("L01m", "PASS", f"ширина {width}: горизонтального скролла нет")
        hit = click_reaches(page, "#hudLeadForm button[type=submit]")
        nav = page.locator(".gm-nav a[href='#cases']")
        footer = page.locator(".gm-footer")
        if nav.count() and footer.count():
            add("L01m", "PASS", f"ширина {width}: шапка и подвал на месте")
        else:
            add("L01m", "FAIL", f"ширина {width}: нет шапки или подвала")
        if hit.get("ok"):
            add("L01m", "PASS", f"ширина {width}: кнопка отправки нажимается")
        else:
            add("L01m", "FAIL", f"ширина {width}: кнопка отправки не нажимается ({hit})")


def exercise_lead_form(page, selector: str, gate: str, label: str) -> None:
    form = page.locator(selector)
    if form.count() == 0:
        add(gate, "FAIL", f"{label}: форма не найдена")
        return
    page.evaluate(
        """(sel) => {
      const form = document.querySelector(sel);
      const modal = form.closest('#cost-modal');
      if (modal) modal.classList.add('active');
      if (form.id === 'callbackForm') {
        document.getElementById('floatPanel')?.classList.add('open');
        document.querySelector('[data-float-tab="call"]')?.click();
      }
      form.scrollIntoView({block: 'center'});
    }""",
        selector,
    )
    contact = form.locator(".contact-value-input")
    try:
        contact.first.wait_for(state="visible", timeout=5000)
    except Exception as err:  # noqa: BLE001
        add(gate, "FAIL", f"{label}: поле контакта не видно ({err.__class__.__name__})")
        return
    channels = form.locator("[data-channel]")
    if channels.count() < 3:
        add(gate, "FAIL", f"{label}: нет трёх каналов связи")
    else:
        add(gate, "PASS", f"{label}: есть Telegram, телефон и почта")
    honey = form.locator('input[name="website"]')
    if honey.count() == 0:
        add(gate, "FAIL", f"{label}: нет ловушки website")
        return
    add(gate, "PASS", f"{label}: ловушка website на месте")

    def snap() -> int:
        return len(LEAD_POSTS)

    def no_post(start: int, text: str) -> None:
        if len(LEAD_POSTS) != start:
            add(gate, "FAIL", f"{label}: при ошибке «{text}» ушёл запрос на сервер")
        else:
            add(gate, "PASS", f"{label}: «{text}» без отправки на сервер")

    start = snap()
    form.locator('[name="name"]').fill("Я")
    contact.fill("@smoke_user")
    pdn = form.locator('[name="pdn"]')

    def set_pdn(on: bool) -> None:
        if pdn.count():
            pdn.evaluate("(el, on) => { el.checked = !!on; }", on)

    set_pdn(True)
    form.locator('button[type="submit"]').click()
    err = form.locator(".form-error")
    err.wait_for(state="visible", timeout=5000)
    if "Укажите имя" not in err.inner_text():
        add(gate, "FAIL", f"{label}: короткое имя не показало ошибку")
    else:
        no_post(start, "короткое имя")

    start = snap()
    form.locator('[name="name"]').fill("Тест")
    contact.fill("x")
    form.locator('[data-channel="telegram"]').click()
    form.locator('button[type="submit"]').click()
    page.wait_for_timeout(200)
    if "Telegram" not in err.inner_text() and "username" not in err.inner_text():
        add(gate, "FAIL", f"{label}: плохой Telegram не отклонён ({err.inner_text()!r})")
    else:
        no_post(start, "плохой Telegram")

    start = snap()
    form.locator('[data-channel="email"]').click()
    contact.fill("не-почта")
    form.locator('button[type="submit"]').click()
    page.wait_for_timeout(200)
    if "email" not in err.inner_text().lower() and "почт" not in err.inner_text().lower():
        add(gate, "FAIL", f"{label}: плохая почта не отклонена ({err.inner_text()!r})")
    else:
        no_post(start, "плохая почта")

    start = snap()
    form.locator('[data-channel="phone"]').click()
    contact.fill("12")
    form.locator('button[type="submit"]').click()
    page.wait_for_timeout(200)
    if "телефон" not in err.inner_text().lower():
        add(gate, "FAIL", f"{label}: плохой телефон не отклонён ({err.inner_text()!r})")
    else:
        no_post(start, "плохой телефон")

    if pdn.count():
        start = snap()
        form.locator('[data-channel="telegram"]').click()
        contact.fill("@smoke_user")
        set_pdn(False)
        form.locator('button[type="submit"]').click()
        page.wait_for_timeout(200)
        if "согласие" not in err.inner_text().lower():
            add(gate, "FAIL", f"{label}: без согласия форма не остановилась")
        else:
            no_post(start, "нет согласия")
        set_pdn(True)

    start = snap()
    form.locator('[data-channel="telegram"]').click()
    form.locator('[name="name"]').fill("Тест")
    contact.fill("@smoke_user")
    honey.evaluate("el => { el.value = 'spam'; }")
    form.locator('button[type="submit"]').click()
    try:
        page.wait_for_function(
            """(sel) => {
              const t = (document.querySelector(sel + ' .form-error')?.textContent || '').toLowerCase();
              return t.includes('отклонено') || t.includes('ошибка отправки') || t.includes('не удалось отправить');
            }""",
            arg=selector,
            timeout=5000,
        )
    except Exception:  # noqa: BLE001
        pass
    if len(LEAD_POSTS) <= start:
        add(gate, "FAIL", f"{label}: ловушка не ушла на сервер, проверку не сделать")
    elif not LEAD_POSTS[-1]["website"].strip():
        add(gate, "FAIL", f"{label}: сервер не увидел ловушку")
    else:
        shown = err.inner_text().lower()
        if "отклонено" in shown or "ошибка отправки" in shown or "не удалось отправить" in shown:
            add(gate, "PASS", f"{label}: ловушка приводит к ошибке, успех не показан")
        else:
            add(gate, "FAIL", f"{label}: отказ из-за ловушки не показан человеку ({err.inner_text()!r})")
    if page.locator(".site-toast--success").count():
        add(gate, "FAIL", f"{label}: при ловушке всплыло «успешно»")

    honey.evaluate("el => { el.value = ''; }")
    form.locator('[name="name"]').fill("Тест")
    contact.fill("@smoke_user")
    set_pdn(True)
    start = snap()
    form.locator('button[type="submit"]').click()
    try:
        page.locator(".site-toast--success").last.wait_for(state="visible", timeout=8000)
    except Exception as err:  # noqa: BLE001
        add(gate, "FAIL", f"{label}: успешный ответ сервера не показан ({err.__class__.__name__})")
        return
    if len(LEAD_POSTS) <= start:
        add(gate, "FAIL", f"{label}: успех без запроса")
        return
    target = LEAD_POSTS[-1]["url"]
    if "/api/leads" not in target:
        add(gate, "FAIL", f"{label}: заявка ушла не на /api/leads")
        return
    add(gate, "PASS", f"{label}: чистая заявка показывает успех, наружу ушёл только подменённый ответ")


def check_index_forms(page, base: str) -> None:
    page.goto(urljoin(base, "/index.html"), wait_until="domcontentloaded")
    html = page.content()
    if "hudLeadForm" in html and "quizForm" not in html:
        page.wait_for_selector("#hudLeadForm", timeout=8000)
        if "data-no-float-widget" not in html:
            add("L01", "FAIL", "на новой главной нет data-no-float-widget — всплывёт старый виджет")
        elif page.locator("#floatWidget").count():
            add("L01", "FAIL", "на новой главной виден старый плавающий виджет")
        else:
            add("L01", "PASS", "старый плавающий виджет на главной не всплывает")
        if 'id="dirs"' in html or 'class="gm-seo"' in html:
            add("L01", "FAIL", "на главной остался блок направлений")
        else:
            add("L01", "PASS", "с главной убраны направления и сетка услуг, подвал на месте")
        exercise_lead_form(page, "#hudLeadForm", "L01", "форма главной")
        opened = page.evaluate("() => window.__opened || []")
        if any("t.me/" in item for item in opened):
            add("L01", "FAIL", "форма главной открыла Telegram напрямую")
        else:
            add("L01", "PASS", "форма главной не открывает личный Telegram")
        for width in (360, 390, 768):
            page.set_viewport_size({"width": width, "height": 800})
            page.goto(urljoin(base, "/"), wait_until="domcontentloaded")
            page.wait_for_selector("#hudLeadForm", timeout=8000)
            report = overflow_report(page)
            if report["scroll"] > report["w"] + 2 or report["bad"]:
                extra = ", ".join(report["bad"]) if report["bad"] else "страница шире экрана"
                add("L01m", "FAIL", f"главная ширина {width}: горизонтальный выезд — {extra}")
            else:
                add("L01m", "PASS", f"главная ширина {width}: горизонтального скролла нет")
            hit = click_reaches(page, "#hudLeadForm button[type=submit]")
            if hit.get("ok"):
                add("L01m", "PASS", f"главная ширина {width}: кнопка отправки нажимается")
            else:
                add("L01m", "FAIL", f"главная ширина {width}: кнопка отправки не нажимается ({hit})")
        return
    page.wait_for_selector("#quizForm", state="attached", timeout=8000)
    page.evaluate("() => window.openModal && window.openModal()")
    exercise_lead_form(page, "#quizForm", "L01", "квиз на текущей главной")
    page.goto(urljoin(base, "/index.html"), wait_until="domcontentloaded")
    page.wait_for_selector("#callbackForm", state="attached", timeout=8000)
    exercise_lead_form(page, "#callbackForm", "L01", "виджет «Заказать звонок»")


def check_service_form(page, base: str) -> None:
    page.goto(urljoin(base, "/services/telegram-bots/"), wait_until="domcontentloaded")
    page.wait_for_selector('form[data-lead-source="страница Telegram-ботов"]', timeout=8000)
    exercise_lead_form(
        page,
        'form[data-lead-source="страница Telegram-ботов"]',
        "L01",
        "форма страницы Telegram-ботов",
    )


def check_oops(page, base: str) -> None:
    files = find_oops_files()
    if not files:
        add("L02", "FAIL", "страницы «Упс» ещё нет (в корне нет файла со словом «Упс» и кнопкой на главную)")
        return
    rel = files[0].relative_to(ROOT).as_posix()
    page.goto(urljoin(base, "/" + rel), wait_until="domcontentloaded")
    if "Упс" not in page.inner_text("body"):
        add("L02", "FAIL", f"{rel} открылся, но слова «Упс» на экране нет")
        return
    add("L02", "PASS", f"лаба открывается: {rel}")
    links = page.eval_on_selector_all("a", "els => els.map(a => ({href: a.getAttribute('href') || '', text: a.innerText || ''}))")
    home = [
        item
        for item in links
        if "главн" in item["text"].lower()
        or item["href"] in {"/", "/index.html", "index.html", "hud-main.html", "/hud-main.html"}
    ]
    if not home:
        add("L02", "FAIL", "нет кнопки или ссылки «на главную»")
    else:
        href = home[0]["href"]
        if href in {"/", "/index.html", "index.html", "hud-main.html", "/hud-main.html"}:
            add("L02", "PASS", f"ссылка ведёт на главную ({href})")
        else:
            add("L02", "FAIL", f"ссылка «на главную» ведёт на {href}")
        hit = page.evaluate(
            """(href) => {
          const el = [...document.querySelectorAll('a')].find(a => (a.getAttribute('href') || '') === href);
          if (!el) return {ok: false};
          el.scrollIntoView({block:'center'});
          const r = el.getBoundingClientRect();
          const x = Math.min(window.innerWidth - 2, Math.max(2, r.left + r.width / 2));
          const y = Math.min(window.innerHeight - 2, Math.max(2, r.top + r.height / 2));
          const top = document.elementFromPoint(x, y);
          const blocked = !!(top && /chomp|pac/i.test(top.id + top.className) && getComputedStyle(top).pointerEvents !== 'none');
          const inside = !!(top && (top === el || el.contains(top)));
          return {ok: inside && !blocked, blocked};
        }""",
            href,
        )
        if hit.get("ok"):
            add("L02", "PASS", "кнопка на главную кликабельна")
        else:
            add("L02", "FAIL", "кнопку на главную перекрывает пакмен или другой слой")
    for width in (360, 390, 768):
        page.set_viewport_size({"width": width, "height": 800})
        report = overflow_report(page)
        if report["scroll"] > report["w"] + 2 or report["bad"]:
            add("L02", "FAIL", f"ширина {width}: страница «Упс» шире экрана")
        else:
            add("L02", "PASS", f"ширина {width}: «Упс» без горизонтального скролла")


def print_gates() -> int:
    out("")
    out("ВОРОТА ПЕРЕД РЕКЛАМОЙ")
    colors = {}
    for name in ("L01", "L01m", "L02", "L03"):
        colors[name] = gate_color(name)
        out(f"  {name}: {colors[name]}")
    ready = all(colors[name] == "GREEN" for name in colors)
    out("ИТОГ: " + ("можно смотреть рекламу" if ready else "к рекламе ещё рано"))
    fails = [item for item in RESULTS if item[1] == "FAIL"]
    return 1 if fails or not ready else 0


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    parser = argparse.ArgumentParser(description="Дымовая приёмка запуска сайта-визитки")
    parser.add_argument("--base", default="http://127.0.0.1:8899", help="локальный сервер")
    parser.add_argument("--live", action="store_true", help="дополнительно открыть https://dev2026.ru без форм")
    parser.add_argument("--live-base", default="https://dev2026.ru")
    parser.add_argument("--headed", action="store_true", help="показать окно браузера")
    args = parser.parse_args()
    base = args.base.rstrip("/")

    if not is_local(base):
        out("Формы можно гонять только на localhost / 127.0.0.1. Для прода используйте --live.")
        return 2

    try:
        fetch(urljoin(base, "/hud-main.html"))
    except Exception as err:  # noqa: BLE001
        out("Локальный сервер не отвечает. В папке сайта выполните:")
        out("  python -m http.server 8899")
        out(f"Причина: {err}")
        return 2

    check_urls(base, live=False)
    if args.live:
        try:
            check_urls(args.live_base.rstrip("/"), live=True)
        except Exception as err:  # noqa: BLE001
            add("L01", "FAIL", f"прод не открылся: {err}")
            add("L03", "FAIL", "прод не открылся, URL услуг не проверены")
    else:
        add("L01", "SKIP", "прод не смотрели: запустите с --live, чтобы проверить код 200")
        add("L03", "SKIP", "прод-адреса не смотрели (нужен --live)")

    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        add("L01", "FAIL", "нет пакета playwright. Установите: python -m pip install playwright && python -m playwright install chromium")
        return print_gates()

    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(headless=not args.headed)
            context = browser.new_context(viewport={"width": 1280, "height": 800})
            context.route("**/*", guard)
            context.add_init_script(
                """
                window.__opened = [];
                window.open = function (url) {
                  window.__opened.push(String(url || ''));
                  return null;
                };
                try { sessionStorage.setItem('gm_exit_shown_v4', '1'); } catch (e) {}
                """
            )
            page = context.new_page()
            page.set_default_timeout(8000)
            for name, fn in (
                ("HUD", lambda: check_hud_behavior(page, base)),
                ("формы сайта", lambda: check_index_forms(page, base)),
                ("форма услуги", lambda: check_service_form(page, base)),
                ("Упс", lambda: check_oops(page, base)),
            ):
                try:
                    fn()
                except Exception as err:  # noqa: BLE001
                    add("L01", "FAIL", f"{name}: проверка оборвалась ({err.__class__.__name__}: {str(err)[:180]})")
            browser.close()
    except Exception as err:  # noqa: BLE001
        message = str(err)
        if "Executable doesn't exist" in message or "browserType.launch" in message:
            add("L01", "FAIL", "браузер проверки не установлен: python -m playwright install chromium")
        else:
            add("L01", "FAIL", f"браузерная проверка оборвалась: {message[:240]}")

    return print_gates()


if __name__ == "__main__":
    sys.exit(main())
