import './styles/styles.css'
import './styles/animations.css'
import './styles/layout.css'
import './styles/audio_player.css'
import './styles/audio_player_extras.css'
import './styles/panes.css'
import './styles/snackbar.css'
import './styles/buttons.css'
import './styles/playlist_folder.css'
import './styles/popup_menu.css'
import './styles/extra_list.css'
import './styles/skeleton.css'
import './styles/pagination.css'
import './styles/upnext.css'
import './styles/lists.css'
import './styles/shortcut_overlay.css'

import { MainPane } from './ui/Containers';
import Dashboard from './ui/Dashboard';
import SnackbarProvider from './hooks/SnackbarContext';
import Footer from './ui/Footer'
import DataPane from './ui/DataPane'
import OfflineNotice from './ui/OfflineNotice'

export default function App() {

	return (
		<>
			<SnackbarProvider>
				<MainPane>
					<Dashboard />
				</MainPane>
				<DataPane />
				<OfflineNotice />
			</SnackbarProvider>
			<Footer />
		</>	
	);
}