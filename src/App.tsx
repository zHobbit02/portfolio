import { About } from './sections/About';
import { Backdrop } from './sections/Backdrop';
import { Career } from './sections/Career';
import { Contact } from './sections/Contact';
import { Gervas } from './sections/Gervas';
import { Hero } from './sections/Hero';
import { Projects } from './sections/Projects';
import { Services } from './sections/Services';
import { Stack } from './sections/Stack';

export default function App() {
  return (
    <>
      <Backdrop />
      <Hero />
      <main>
        <About />
        <Services />
        <Projects intro={<Gervas />} />
        <Career />
        <Stack />
      </main>
      <Contact />
    </>
  );
}
