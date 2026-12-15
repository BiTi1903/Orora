import {test,expect} from '@playwright/test';
import {mount,render} from './fixtures';

test('Back restores the product card when the content above it grows 88 pixels',async({page})=>{
 await mount(page,`import Scroll from '/src/components/ScrollToTop.jsx';
  import {Link,useLocation,useNavigate} from '/qa/runtime.js';
  function Fixture(){
    const path=useLocation().pathname, navigate=useNavigate();
    const [shift,setShift]=R.useState(0);
    return R.createElement('main',null,R.createElement(Scroll),path==='/' ?
      R.createElement('section',{id:'shop',style:{paddingTop:1300+shift,paddingBottom:1800}},
        R.createElement('div',{className:'gallery-item',style:{transition:'none'}},R.createElement(Link,{to:'/product/serum'},'Serum')))
      : R.createElement('button',{onClick:()=>{setShift(88);navigate(-1);}},'Back'));
  }
  ${render("R.createElement(Fixture)")}`);
 const card=page.locator('.gallery-item');
 await expect(card).toBeVisible();
 await page.evaluate(()=>window.scrollTo({top:1100,behavior:'instant'}));
 const position=()=>card.evaluate(node=>node.offsetTop-window.scrollY);
 const y=await position();
 await page.getByText('Serum').click();
 await page.getByText('Back').click();
 await expect.poll(position).toBe(y);
 await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBe(1188);
});
