import css from "./ImprintPage.sass?inline"
import {createElement, PageContext, PageFactory} from "@opendaw/lib-jsx"
import {StudioService} from "@/service/StudioService.ts"
import {Html} from "@opendaw/lib-dom"
import {Colors} from "@opendaw/studio-enums"
import {installScrollbars} from "@/ui/components/Scrollbars"
import {BackButton} from "@/ui/pages/BackButton"

const className = Html.adoptStyleSheet(css, "ImprintPage")

export const ImprintPage: PageFactory<StudioService> = ({lifecycle, service}: PageContext<StudioService>) => (
    <div className={className} onConnect={host => lifecycle.own(installScrollbars(host))}>
        <BackButton lifecycle={lifecycle} service={service}/>
        <h1>About this studio</h1>
        <p>openDAW by André Michelle and contributors. This edition is hosted by Morpheus.</p>
        <p><a style={{color: Colors.blue}} href="/credits.html">Credits, licenses and source download</a></p>
        <p><a style={{color: Colors.blue}} href="https://opendaw.org">Original openDAW project</a></p>
    </div>
)
