import javax.swing.*;
import java.awt.*;
import java.util.*;
import java.util.concurrent.*;

public class CrimeAnalyzerGUI extends JFrame {

    private JTextField searchInput;
    private JButton analyzeBtn;
    private JPanel chartContainer;
    private JLabel statusLabel;

    public CrimeAnalyzerGUI() {
        setTitle("Crime Data Analyzer");
        setSize(800, 600);
        setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);
        setLocationRelativeTo(null);
        setLayout(new BorderLayout(10, 10));

        // --- TOP PANEL (Search Bar) ---
        JPanel topPanel = new JPanel(new FlowLayout(FlowLayout.CENTER, 10, 10));
        topPanel.add(new JLabel("Enter Topic (e.g., Forensic_science):"));

        searchInput = new JTextField(25);
        topPanel.add(searchInput);

        analyzeBtn = new JButton("Analyze");
        topPanel.add(analyzeBtn);

        statusLabel = new JLabel("");
        statusLabel.setForeground(Color.GRAY);
        topPanel.add(statusLabel);

        add(topPanel, BorderLayout.NORTH);

        // --- CENTER PANEL (Chart Container) ---
        chartContainer = new JPanel(new BorderLayout());
        chartContainer.setBackground(Color.WHITE);
        add(chartContainer, BorderLayout.CENTER);

        // --- ACTION LISTENER ---
        analyzeBtn.addActionListener(e -> runAnalysis());
    }

    private void runAnalysis() {
        String keyword = searchInput.getText().trim();
        if (keyword.isEmpty()) {
            JOptionPane.showMessageDialog(this, "Please enter a topic to search.", "Input Error", JOptionPane.ERROR_MESSAGE);
            return;
        }

        // Disable button and show loading text
        analyzeBtn.setEnabled(false);
        statusLabel.setText("Fetching data and analyzing... Please wait.");
        chartContainer.removeAll();
        chartContainer.revalidate();
        chartContainer.repaint();

        // RUN SCRAPING IN A BACKGROUND THREAD (SwingWorker)
        // This prevents the GUI from freezing while making network requests
        SwingWorker<Map<String, Integer>, Void> worker = new SwingWorker<>() {
            @Override
            protected Map<String, Integer> doInBackground() throws Exception {
                // Construct Wikipedia URL based on user input
                // Note: Wikipedia uses underscores for spaces
                String formattedKeyword = keyword.replace(" ", "_");
                String targetUrl = "https://en.wikipedia.org/wiki/" + formattedKeyword;

                // Use the ExecutorService exactly like your original Main.java
                int cores = Runtime.getRuntime().availableProcessors();
                ExecutorService threadPool = Executors.newFixedThreadPool(cores);

                // Reusing your existing PaperAnalysisTask class
                Future<PaperAnalysisTask.Result> future = threadPool.submit(new PaperAnalysisTask(targetUrl, "CRIME"));

                Map<String, Integer> keywordStats = new HashMap<>();

                // Block until thread is done
                PaperAnalysisTask.Result res = future.get();
                if (res != null) {
                    for (String feature : res.itemsFound) {
                        keywordStats.put(feature, keywordStats.getOrDefault(feature, 0) + 1);
                    }
                }

                threadPool.shutdown();
                return keywordStats;
            }

            @Override
            protected void done() {
                try {
                    Map<String, Integer> results = get();

                    if (results.isEmpty()) {
                        statusLabel.setText("Analysis complete. No specific crime features found for this topic.");
                    } else {
                        statusLabel.setText("Analysis complete!");
                        // Re-use your existing SimpleBarChart!
                        SimpleBarChart chart = new SimpleBarChart(results, "Crime Features Found in: " + keyword);
                        chartContainer.add(chart, BorderLayout.CENTER);
                        chartContainer.revalidate();
                        chartContainer.repaint();
                    }
                } catch (Exception ex) {
                    statusLabel.setText("Error during analysis.");
                    ex.printStackTrace();
                } finally {
                    analyzeBtn.setEnabled(true);
                }
            }
        };

        worker.execute();
    }

    public static void main(String[] args) {
        // Run the GUI creation on the Event Dispatch Thread (EDT) for thread-safety
        SwingUtilities.invokeLater(() -> {
            new CrimeAnalyzerGUI().setVisible(true);
        });
    }
}