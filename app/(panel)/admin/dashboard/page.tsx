import styles from "./dashboard.module.css";
import { LuPackage } from "react-icons/lu";

const ROWS = [
  "id",
  "name",
  "email",
  "number",
  "order date",
  "total amount",
  "status",
];

const ORDERS = [
  {
    id: 1,
    name: "John Doe",
    email: "john.doe@example.com",
    number: "123-456-7890",
    orderDate: "2023-06-01",
    status: "Completed",
    totalAmount: "$100.00",
  },
  {
    id: 2,
    name: "Jane Doe",
    email: "jane.doe@example.com",
    number: "098-765-4321",
    orderDate: "2023-06-02",
    status: "Pending",
    totalAmount: "$50.00",
  },
  {
    id: 3,
    name: "Bob Smith",
    email: "bob.smith@example.com",
    number: "555-123-4567",
    orderDate: "2023-06-03",
    status: "Pending",
    totalAmount: "$75.00",
  },
  {
    id: 4,
    name: "Alice Johnson",
    email: "alice.johnson@example.com",
    number: "111-222-3333",
    orderDate: "2023-06-04",
    status: "Pending",
    totalAmount: "$200.00",
  },
  {
    id: 5,
    name: "Charlie Brown",
    email: "charlie.brown@example.com",
    number: "444-555-6666",
    orderDate: "2023-06-05",
    status: "Pending",
    totalAmount: "$350.00",
  },
  {
    id: 6,
    name: "David Wilson",
    email: "david.wilson@example.com",
    number: "777-888-9999",
    orderDate: "2023-06-06",
    status: "Pending",
    totalAmount: "$400.00",
  },
  {
    id: 7,
    name: "Eve Davis",
    email: "eve.davis@example.com",
    number: "123-456-7890",
    orderDate: "2023-06-07",
    status: "Pending",
    totalAmount: "$450.00",
  },
  {
    id: 8,
    name: "Frank Miller",
    email: "frank.miller@example.com",
    number: "098-765-4321",
    orderDate: "2023-06-08",
    status: "Pending",
    totalAmount: "$500.00",
  },
  {
    id: 9,
    name: "Grace Lee",
    email: "grace.lee@example.com",
    number: "111-222-3333",
    orderDate: "2023-06-09",
    status: "Pending",
    totalAmount: "$550.00",
  },
];

const ORDER_REPORTS = [
  {
    label: "Total orders",
    value: ORDERS.length,
    description: "Orders in this sample",
  },
  {
    label: "Pending orders",
    value: ORDERS.filter((order) => order.status === "Pending").length,
    description: "Need follow-up",
  },
  {
    label: "Completed orders",
    value: ORDERS.filter((order) => order.status === "Completed").length,
    description: "Marked as completed",
  },
];

export default function Dashboard() {
  return (
    <div className={styles.dashboardContainer}>
      <h1 className={styles.sectionTitle}>Dashboard</h1>
      <section
        aria-label="Order summary"
        className={styles.reportSection}
      >
        {ORDER_REPORTS.map((report) => (
          <article className={styles.reportCard} key={report.label}>
            <h2 className={styles.reportLabel}>{report.label}</h2>
            <p className={styles.reportValue}>{report.value}</p>
            <span className={styles.reportDescription}>
              {report.description}
            </span>
          </article>
        ))}
      </section>

      <section className={styles.orderSection}>
        <div className={styles.tableCard}>
          <h2 className={styles.tableCaption} id="orders-table-caption">
            <span className={styles.captionContent}>
              <LuPackage aria-hidden="true" className={styles.packageIcon} />
              Your Orders
            </span>
          </h2>
          <div className={styles.tableWrapper}>
            <table
              aria-labelledby="orders-table-caption"
              className={styles.orderTable}
            >
              <thead>
                <tr>
                  {ROWS.map((row) => (
                    <th key={row}>{row}</th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {ORDERS.map((order) => (
                  <tr key={order.id}>
                    <td>{order.id}</td>
                    <td>{order.name}</td>
                    <td>{order.email}</td>
                    <td>{order.number}</td>
                    <td>{order.orderDate}</td>
                    <td>{order.totalAmount}</td>
                    <td>
                      <span
                        className={
                          styles.status +
                          " " +
                          (order.status === "Pending"
                            ? styles.pendingStatus
                            : styles.completedStatus)
                        }
                      >
                        {order.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
