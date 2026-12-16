import { chromium } from 'playwright-core';
import fs from 'node:fs'; import path from 'node:path';
const base='http://127.0.0.1:3002', out=path.resolve('captures'); fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']}); const page=await browser.newPage({viewport:{width:1600,height:1000}});
await page.route('**/@react-router/data**',async route=>{const res=await route.fetch(); let body=await res.text(); body=body.replaceAll('[SENSITIVE]','clxxxxxxxxxxxxxxxxxxxxxxxxx'); await route.fulfill({response:res,body,headers:{...res.headers(),'content-type':'text/x-component'}})});
async function snap(name,url){await page.goto(base+url,{waitUntil:'domcontentloaded'});await page.waitForTimeout(1200);await page.screenshot({path:path.join(out,name+'.png'),fullPage:true});console.log(name,(await page.locator('body').innerText()).slice(0,200).replace(/\n/g,' | '));}
await snap('01-landing','/'); await page.getByRole('button',{name:'Run sample check'}).click(); await page.waitForTimeout(1000); await page.screenshot({path:path.join(out,'02-sample-verdict.png'),fullPage:true}); console.log('02',(await page.locator('body').innerText()).slice(0,700).replace(/\n/g,' | '));
await snap('03-check','/check'); await snap('04-sources','/sources'); await snap('05-integrate','/integrate'); await snap('06-runs','/runs'); await browser.close();
