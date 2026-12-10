import Link from 'next/link';

export const metadata = { title: 'About' };

export default function AboutPage() {
  return (
    <>
      <section className="page-header">
        <div className="container">
          <h1>About Next Level Lighting</h1>
          <p>Lighting built by people who actually wire trucks.</p>
        </div>
      </section>
      <section className="section">
        <div className="container" style={{ maxWidth: 760 }}>
          {/* Edit this text to tell your story */}
          <p>
            Next Level Lighting makes rock lights, mounts and lighting controllers for trucks, Jeeps,
            UTVs and work rigs. We got tired of lights that fail after one muddy season and installs
            that look like a rat&apos;s nest under the frame — so we started building our own.
          </p>
          <p>
            Our lights are fully potted to keep water and grime out. Our magnetic mounts let you put
            a light anywhere there&apos;s steel without drilling. And our controller and switch panel
            put every light and accessory on one clean panel.
          </p>
          <p>
            We&apos;re working toward building our rock lights right here in the USA.
          </p>
          <p style={{ marginTop: 32 }}>
            <Link href="/contact" className="btn btn-primary">
              Talk to us
            </Link>
          </p>
        </div>
      </section>
    </>
  );
}
