import { Link } from 'react-router-dom';
import { LinkedInIcon, TwitterIcon } from './icons/icons';
import { Power } from 'lucide-react';

export const Footer = () => {
  return (
    <footer className="border-t border-gray-700/50 bg-gray-900 text-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <Power className="h-6 w-6 text-parascape-green" />
              <h3 className="text-lg font-semibold text-white">Parascape</h3>
            </div>
            <p className="text-sm text-gray-400">
              Boot up your local business with digital solutions designed for Humboldt County
            </p>
            <div className="flex space-x-4">
              <a href="#" className="text-gray-400 hover:text-parascape-green transition-colors">
                <LinkedInIcon className="h-5 w-5" />
              </a>
              <a href="#" className="text-gray-400 hover:text-parascape-green transition-colors">
                <TwitterIcon className="h-5 w-5" />
              </a>
            </div>
          </div>

          <div>
            <h3 className="mb-4 text-lg font-semibold text-white">Services</h3>
            <ul className="space-y-2 text-sm text-gray-400">
              <li>
                <Link to="/services#web" className="hover:text-parascape-green transition-colors">Web Development</Link>
              </li>
              <li>
                <Link to="/services#brand" className="hover:text-parascape-green transition-colors">Branding</Link>
              </li>
              <li>
                <Link to="/services#content" className="hover:text-parascape-green transition-colors">Content Creation</Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-lg font-semibold text-white">Company</h3>
            <ul className="space-y-2 text-sm text-gray-400">
              <li>
                <Link to="/about" className="hover:text-parascape-green transition-colors">About Us</Link>
              </li>
              <li>
                <Link to="/success-stories" className="hover:text-parascape-green transition-colors">Success Stories</Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-parascape-green transition-colors">Contact</Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-lg font-semibold text-white">Contact</h3>
            <ul className="space-y-2 text-sm text-gray-400">
              <li>Humboldt County, CA</li>
              <li>contact@parascape.com</li>
              <li>1(707)362-6816</li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-gray-700/50 pt-8 text-center text-sm text-gray-400">
          <p>© {new Date().getFullYear()} Parascape. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};
