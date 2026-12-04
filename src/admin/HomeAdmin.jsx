import VisualBuilder from "./builder/VisualBuilder";
export default function HomeAdmin({workspace="home",storeSection="links",storeVersion=0}){
 return <section className="home-admin"><div className="home-builder-panel"><VisualBuilder workspace={workspace} requestedStoreSection={storeSection} requestedStoreVersion={storeVersion}/></div></section>;
}
