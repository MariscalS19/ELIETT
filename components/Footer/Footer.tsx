import Link from 'next/link';
import styles from './Footer.module.css';

const currentYear = new Date().getFullYear();

export default function Footer() {
    return (
        <footer className={styles.footer}>
            <div className={styles.content}>
                <div className={styles.brandBlock}>
                    <p className={styles.brand}>ELIETT</p>
                    <p className={styles.copy}>
                        Timeless pieces designed for everyday wear.
                    </p>
                </div>

                <nav className={styles.links} aria-label='Footer links'>
                    <Link href='/about'>About</Link>
                    <a href='mailto:hello@eliett.com'>Contact</a>
                    <Link href='/login'>Admin</Link>
                </nav>
            </div>

            <p className={styles.legal}>
                © {currentYear} ELIETT. All rights reserved.
            </p>
        </footer>
    );
}
