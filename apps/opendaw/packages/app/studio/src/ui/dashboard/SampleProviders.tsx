import {createElement} from "@opendaw/lib-jsx"
import {RailSection} from "@/ui/dashboard/RailSection"
import {FlexSpacer} from "@/ui/components/FlexSpacer"

type Provider = { name: string, href: string }

const providers: ReadonlyArray<Provider> = [
    {name: "Loopmasters", href: "https://www.loopmasters.com/"},
    {name: "ModeAudio", href: "https://modeaudio.com/"}
]

export const SampleProviders = () => (
    <RailSection title="Samples" vertical={true}>
        <FlexSpacer pixels={0}/>
        {providers.map(({name, href}) => (
            <a className="provider" href={href} target="_blank" rel="noopener noreferrer" title={name}>
                {name}
            </a>
        ))}
    </RailSection>
)
